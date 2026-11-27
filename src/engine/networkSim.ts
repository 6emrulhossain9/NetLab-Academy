import { calculateSubnet, isIpInSubnet, parseIpv4ToInt } from './subnetting';

export type DeviceKind = 'pc' | 'switch' | 'router' | 'server' | 'dns' | 'firewall';

export interface StaticRoute {
  destination: string; // e.g. '10.0.2.0' or '0.0.0.0'
  cidr: number;
  nextHop: string;
  metric: number;
}

export interface MacTableEntry {
  mac: string;
  portId: string;
  vlan: number;
  learnedAt: number;
}

export interface ArpEntry {
  ip: string;
  mac: string;
}

export interface FirewallRule {
  id: string;
  action: 'allow' | 'deny';
  protocol: 'ANY' | 'ICMP' | 'TCP' | 'UDP';
  port?: number;
  note: string;
}

export interface SimDevice {
  id: string;
  name: string;
  kind: DeviceKind;
  x: number;
  y: number;
  ip: string; // Primary IP (empty for pure L2 switch)
  cidr: number;
  mac: string;
  gateway: string;
  vlan: number;
  dnsServer?: string;
  // Router second interface for multi-segment routing
  secondaryIp?: string;
  secondaryCidr?: number;
  secondaryMac?: string;
  routes: StaticRoute[];
  macTable: MacTableEntry[];
  arpTable: ArpEntry[];
  firewallRules?: FirewallRule[];
  dnsRecords?: Record<string, string>;
}

export interface SimLink {
  id: string;
  from: string;
  to: string;
  up: boolean;
  mode: 'access' | 'trunk';
  vlan: number; // used when access mode
  latencyMs: number;
}

export interface NetworkTopology {
  id: string;
  name: string;
  description: string;
  devices: SimDevice[];
  links: SimLink[];
}

export interface PacketHop {
  step: number;
  deviceId: string;
  deviceName: string;
  deviceKind: DeviceKind;
  action: 'originate' | 'arp' | 'switch-learn' | 'switch-flood' | 'switch-forward' | 'route' | 'firewall' | 'deliver' | 'drop';
  summary: string;
  detail: string;
  l2Header: string;
  l3Header: string;
  l4Header: string;
  ttl: number;
  vlan?: number;
  latencyMs: number;
  linkId?: string;
}

export interface SimulationResult {
  delivered: boolean;
  reason: string;
  totalLatencyMs: number;
  hops: PacketHop[];
  updatedTopology: NetworkTopology;
}

export function cloneTopology(topo: NetworkTopology): NetworkTopology {
  return JSON.parse(JSON.stringify(topo)) as NetworkTopology;
}

function getDeviceIps(dev: SimDevice): { ip: string; cidr: number; mac: string }[] {
  const list: { ip: string; cidr: number; mac: string }[] = [];
  if (dev.ip) list.push({ ip: dev.ip, cidr: dev.cidr, mac: dev.mac });
  if (dev.secondaryIp && dev.secondaryCidr !== undefined) {
    list.push({
      ip: dev.secondaryIp,
      cidr: dev.secondaryCidr,
      mac: dev.secondaryMac || dev.mac,
    });
  }
  return list;
}

function findLongestPrefixRoute(router: SimDevice, dstIp: string): StaticRoute | null {
  const candidates: StaticRoute[] = [];
  for (const iface of getDeviceIps(router)) {
    const sub = calculateSubnet(iface.ip, iface.cidr);
    if (sub.valid && isIpInSubnet(dstIp, sub.networkAddress, iface.cidr)) {
      candidates.push({
        destination: sub.networkAddress,
        cidr: iface.cidr,
        nextHop: 'DIRECT',
        metric: 0,
      });
    }
  }
  for (const route of router.routes) {
    if (isIpInSubnet(dstIp, route.destination, route.cidr)) {
      candidates.push(route);
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (b.cidr !== a.cidr) return b.cidr - a.cidr;
    return a.metric - b.metric;
  });
  return candidates[0];
}

function findLinkBetween(links: SimLink[], a: string, b: string): SimLink | undefined {
  return links.find((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
}

function getNeighbors(topo: NetworkTopology, deviceId: string): { device: SimDevice; link: SimLink }[] {
  const result: { device: SimDevice; link: SimLink }[] = [];
  for (const link of topo.links) {
    if (!link.up) continue;
    const otherId = link.from === deviceId ? link.to : link.to === deviceId ? link.from : null;
    if (!otherId) continue;
    const dev = topo.devices.find((d) => d.id === otherId);
    if (dev) result.push({ device: dev, link });
  }
  return result;
}

/**
 * Find L2-reachable target device (across switches on matching VLAN) using BFS.
 */
function findL2Path(
  topo: NetworkTopology,
  startId: string,
  targetIp: string,
  sourceVlan: number
): { path: string[]; target: SimDevice; links: SimLink[] } | null {
  const visited = new Set<string>([startId]);
  const queue: { id: string; path: string[]; links: SimLink[]; vlan: number }[] = [
    { id: startId, path: [startId], links: [], vlan: sourceVlan },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curDev = topo.devices.find((d) => d.id === cur.id);
    if (!curDev) continue;

    if (cur.id !== startId) {
      const ips = getDeviceIps(curDev);
      if (ips.some((iface) => iface.ip === targetIp)) {
        return { path: cur.path, target: curDev, links: cur.links };
      }
      // Do not pass L2 frames straight through another L3 router unless it's the target
      if (curDev.kind === 'router') {
        continue;
      }
    }

    for (const { device: next, link } of getNeighbors(topo, cur.id)) {
      if (visited.has(next.id)) continue;
      // Enforce VLAN isolation on access links
      if (link.mode === 'access' && link.vlan !== cur.vlan && next.kind !== 'router' && curDev.kind !== 'router') {
        continue;
      }
      // If destination endpoint has a VLAN and we arrive via access link, verify match
      if (
        (next.kind === 'pc' || next.kind === 'server' || next.kind === 'dns') &&
        next.vlan !== cur.vlan &&
        link.mode === 'access'
      ) {
        continue;
      }
      visited.add(next.id);
      queue.push({
        id: next.id,
        path: [...cur.path, next.id],
        links: [...cur.links, link],
        vlan: cur.vlan,
      });
    }
  }
  return null;
}

export function simulatePacket(
  topology: NetworkTopology,
  sourceId: string,
  destinationIp: string,
  protocol: 'ICMP' | 'TCP' | 'UDP' = 'ICMP',
  dstPort = 80
): SimulationResult {
  const topo = cloneTopology(topology);
  const hops: PacketHop[] = [];
  let stepNum = 1;
  let totalLatency = 0;
  let ttl = 64;

  const srcDev = topo.devices.find((d) => d.id === sourceId);
  if (!srcDev || !srcDev.ip) {
    return {
      delivered: false,
      reason: 'Source device must have a valid IPv4 address.',
      totalLatencyMs: 0,
      hops: [],
      updatedTopology: topo,
    };
  }

  if (parseIpv4ToInt(destinationIp) === null) {
    return {
      delivered: false,
      reason: `Invalid destination IPv4 address "${destinationIp}".`,
      totalLatencyMs: 0,
      hops: [],
      updatedTopology: topo,
    };
  }

  const l4Text =
    protocol === 'ICMP'
      ? 'ICMP Echo Request (Type 8, Code 0)'
      : `${protocol} SrcPort:51420 -> DstPort:${dstPort}${protocol === 'TCP' ? ' [SYN]' : ''}`;

  hops.push({
    step: stepNum++,
    deviceId: srcDev.id,
    deviceName: srcDev.name,
    deviceKind: srcDev.kind,
    action: 'originate',
    summary: `Packet created at ${srcDev.name}`,
    detail: `Source ${srcDev.ip}/${srcDev.cidr} prepares ${protocol} packet destined for ${destinationIp}.`,
    l2Header: `Src MAC ${srcDev.mac} -> Pending ARP`,
    l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
    l4Header: l4Text,
    ttl,
    vlan: srcDev.vlan,
    latencyMs: 0,
  });

  // Check if loopback or self
  if (destinationIp === srcDev.ip || destinationIp === '127.0.0.1') {
    hops.push({
      step: stepNum++,
      deviceId: srcDev.id,
      deviceName: srcDev.name,
      deviceKind: srcDev.kind,
      action: 'deliver',
      summary: 'Delivered locally via loopback stack',
      detail: `${destinationIp} resolves directly to ${srcDev.name}'s local network stack.`,
      l2Header: 'Loopback (no Ethernet frame)',
      l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
      l4Header: l4Text,
      ttl,
      latencyMs: 0.2,
    });
    return {
      delivered: true,
      reason: 'Delivered to local interface.',
      totalLatencyMs: 0.2,
      hops,
      updatedTopology: topo,
    };
  }

  let currentId = srcDev.id;
  let currentVlan = srcDev.vlan;
  let currentSrcMac = srcDev.mac;
  const visitedRouters = new Set<string>();

  for (let hopLimit = 0; hopLimit < 12; hopLimit++) {
    const currentDev = topo.devices.find((d) => d.id === currentId)!;
    const isCurrentRouter = currentDev.kind === 'router';

    // Determine next L3 IP target (either direct destination if on-subnet, or next-hop gateway)
    let nextL3Ip = destinationIp;

    if (!isCurrentRouter) {
      const srcSubnet = calculateSubnet(currentDev.ip, currentDev.cidr);
      const sameSubnet = srcSubnet.valid && isIpInSubnet(destinationIp, srcSubnet.networkAddress, currentDev.cidr);
      if (!sameSubnet) {
        if (!currentDev.gateway) {
          hops.push({
            step: stepNum++,
            deviceId: currentDev.id,
            deviceName: currentDev.name,
            deviceKind: currentDev.kind,
            action: 'drop',
            summary: 'No default gateway configured',
            detail: `${destinationIp} is outside ${srcSubnet.networkAddress}/${currentDev.cidr}, and ${currentDev.name} has no default gateway.`,
            l2Header: 'Frame aborted',
            l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
            l4Header: l4Text,
            ttl,
            latencyMs: 0,
          });
          return {
            delivered: false,
            reason: `Unreachable: ${currentDev.name} has no default gateway for remote subnet ${destinationIp}.`,
            totalLatencyMs: totalLatency,
            hops,
            updatedTopology: topo,
          };
        }
        nextL3Ip = currentDev.gateway;
      }
    } else {
      // Router L3 lookup (Longest Prefix Match)
      if (visitedRouters.has(currentDev.id)) {
        hops.push({
          step: stepNum++,
          deviceId: currentDev.id,
          deviceName: currentDev.name,
          deviceKind: currentDev.kind,
          action: 'drop',
          summary: 'Routing loop detected — TTL expired',
          detail: `${currentDev.name} detected a forwarding loop for ${destinationIp}. ICMP Time Exceeded sent.`,
          l2Header: 'Dropped',
          l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=0)`,
          l4Header: 'ICMP Time Exceeded',
          ttl: 0,
          latencyMs: 0,
        });
        return {
          delivered: false,
          reason: `Routing loop at ${currentDev.name} (TTL exceeded).`,
          totalLatencyMs: totalLatency,
          hops,
          updatedTopology: topo,
        };
      }
      visitedRouters.add(currentDev.id);
      ttl -= 1;

      const bestRoute = findLongestPrefixRoute(currentDev, destinationIp);
      if (!bestRoute) {
        hops.push({
          step: stepNum++,
          deviceId: currentDev.id,
          deviceName: currentDev.name,
          deviceKind: currentDev.kind,
          action: 'drop',
          summary: `No route to ${destinationIp}`,
          detail: `${currentDev.name} searched its routing table (Longest Prefix Match) and found no matching prefix or 0.0.0.0/0 default route.`,
          l2Header: 'Dropped',
          l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
          l4Header: 'ICMP Network Unreachable (Type 3, Code 0)',
          ttl,
          latencyMs: 0,
        });
        return {
          delivered: false,
          reason: `ICMP Network Unreachable from ${currentDev.name}: no route to ${destinationIp}.`,
          totalLatencyMs: totalLatency,
          hops,
          updatedTopology: topo,
        };
      }

      nextL3Ip = bestRoute.nextHop === 'DIRECT' ? destinationIp : bestRoute.nextHop;
      hops.push({
        step: stepNum++,
        deviceId: currentDev.id,
        deviceName: currentDev.name,
        deviceKind: currentDev.kind,
        action: 'route',
        summary: `LPM match ${bestRoute.destination}/${bestRoute.cidr} → ${bestRoute.nextHop}`,
        detail: `${currentDev.name} decremented TTL to ${ttl} and selected route ${bestRoute.destination}/${bestRoute.cidr} (${bestRoute.nextHop === 'DIRECT' ? 'directly connected subnet' : `via ${bestRoute.nextHop}`}).`,
        l2Header: `Re-encapsulating L2 frame from ${currentDev.mac}`,
        l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
        l4Header: l4Text,
        ttl,
        latencyMs: 1,
      });
      totalLatency += 1;

      // Update egress MAC/VLAN if router has matching connected subnet
      const matchingIface = getDeviceIps(currentDev).find((iface) => {
        const sub = calculateSubnet(iface.ip, iface.cidr);
        return sub.valid && isIpInSubnet(nextL3Ip, sub.networkAddress, iface.cidr);
      });
      if (matchingIface) {
        currentSrcMac = matchingIface.mac;
      }
      // Try finding destination VLAN when routing into a connected VLAN segment
      const dstDeviceObj = topo.devices.find((d) => getDeviceIps(d).some((i) => i.ip === nextL3Ip));
      if (dstDeviceObj && dstDeviceObj.vlan) {
        currentVlan = dstDeviceObj.vlan;
      }
    }

    // L2 path search toward nextL3Ip
    const l2 = findL2Path(topo, currentId, nextL3Ip, currentVlan);
    if (!l2) {
      // Distinguish VLAN mismatch vs disconnected link
      const targetExists = topo.devices.find((d) => getDeviceIps(d).some((i) => i.ip === nextL3Ip));
      const vlanHint =
        targetExists && targetExists.vlan !== currentVlan
          ? ` (VLAN mismatch: source VLAN ${currentVlan} vs target VLAN ${targetExists.vlan} without inter-VLAN router)`
          : ' (link down, missing cable, or unreachable next-hop)';
      hops.push({
        step: stepNum++,
        deviceId: currentDev.id,
        deviceName: currentDev.name,
        deviceKind: currentDev.kind,
        action: 'drop',
        summary: `ARP failed for ${nextL3Ip}`,
        detail: `${currentDev.name} could not resolve ${nextL3Ip} on Layer 2${vlanHint}.`,
        l2Header: `ARP Who-has ${nextL3Ip}? -> No reply`,
        l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
        l4Header: 'ICMP Host Unreachable',
        ttl,
        vlan: currentVlan,
        latencyMs: 0,
      });
      return {
        delivered: false,
        reason: `ARP failed for ${nextL3Ip}${vlanHint}.`,
        totalLatencyMs: totalLatency,
        hops,
        updatedTopology: topo,
      };
    }

    const targetIface = getDeviceIps(l2.target).find((i) => i.ip === nextL3Ip)!;
    const dstMac = targetIface.mac;

    // ARP cache check & learning on currentDev
    const hasArp = currentDev.arpTable.some((e) => e.ip === nextL3Ip && e.mac === dstMac);
    if (!hasArp) {
      currentDev.arpTable = [
        ...currentDev.arpTable.filter((e) => e.ip !== nextL3Ip),
        { ip: nextL3Ip, mac: dstMac },
      ];
      hops.push({
        step: stepNum++,
        deviceId: currentDev.id,
        deviceName: currentDev.name,
        deviceKind: currentDev.kind,
        action: 'arp',
        summary: `ARP resolved ${nextL3Ip} → ${dstMac}`,
        detail: `${currentDev.name} broadcast ARP Who-has ${nextL3Ip} on VLAN ${currentVlan} and cached ${l2.target.name}'s MAC ${dstMac}.`,
        l2Header: `Src ${currentSrcMac} -> Dst FF:FF:FF:FF:FF:FF (EtherType 0x0806 ARP)`,
        l3Header: `ARP Request/Reply for ${nextL3Ip}`,
        l4Header: 'Layer 2.5 Address Resolution',
        ttl,
        vlan: currentVlan,
        latencyMs: 1,
      });
      totalLatency += 1;
    }

    // Walk intermediate L2 nodes (switches & firewalls)
    for (let i = 1; i < l2.path.length; i++) {
      const nodeId = l2.path[i];
      const prevNodeId = l2.path[i - 1];
      const node = topo.devices.find((d) => d.id === nodeId)!;
      const link = l2.links[i - 1] ?? findLinkBetween(topo.links, prevNodeId, nodeId);
      const linkLatency = link ? link.latencyMs : 1;
      totalLatency += linkLatency;

      if (node.kind === 'switch') {
        const ingressPort = `Port-${prevNodeId}`;
        const existingSrc = node.macTable.find((m) => m.mac === currentSrcMac && m.vlan === currentVlan);
        if (!existingSrc) {
          node.macTable.push({
            mac: currentSrcMac,
            portId: ingressPort,
            vlan: currentVlan,
            learnedAt: Date.now(),
          });
        }
        const knownDst = node.macTable.find((m) => m.mac === dstMac && m.vlan === currentVlan);
        const nextNodeId = l2.path[i + 1];
        if (!knownDst && nextNodeId) {
          // Record destination learning for subsequent replies
          node.macTable.push({
            mac: dstMac,
            portId: `Port-${nextNodeId}`,
            vlan: currentVlan,
            learnedAt: Date.now(),
          });
        }
        hops.push({
          step: stepNum++,
          deviceId: node.id,
          deviceName: node.name,
          deviceKind: node.kind,
          action: knownDst ? 'switch-forward' : 'switch-flood',
          summary: knownDst
            ? `${node.name} unicast-forwarded to ${dstMac}`
            : `${node.name} learned ${currentSrcMac} & flooded VLAN ${currentVlan}`,
          detail: knownDst
            ? `CAM table hit for ${dstMac} on VLAN ${currentVlan} (${link?.mode === 'trunk' ? '802.1Q Trunk' : 'Access'} link). Forwarded out single egress port.`
            : `Learned source MAC ${currentSrcMac} on ${ingressPort}. Destination ${dstMac} was unknown, so frame was flooded within VLAN ${currentVlan}.`,
          l2Header: `Src ${currentSrcMac} -> Dst ${dstMac} (VLAN ${currentVlan})`,
          l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
          l4Header: l4Text,
          ttl,
          vlan: currentVlan,
          latencyMs: linkLatency,
          linkId: link?.id,
        });
      } else if (node.kind === 'firewall') {
        const rules = node.firewallRules || [];
        const matchedRule = rules.find(
          (r) =>
            (r.protocol === 'ANY' || r.protocol === protocol) &&
            (r.port === undefined || r.port === dstPort)
        );
        if (matchedRule && matchedRule.action === 'deny') {
          hops.push({
            step: stepNum++,
            deviceId: node.id,
            deviceName: node.name,
            deviceKind: node.kind,
            action: 'drop',
            summary: `Firewall denied ${protocol}:${dstPort}`,
            detail: `${node.name} matched rule "${matchedRule.note}" and silently dropped the packet.`,
            l2Header: `Src ${currentSrcMac} -> Dst ${dstMac}`,
            l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
            l4Header: l4Text,
            ttl,
            latencyMs: linkLatency,
            linkId: link?.id,
          });
          return {
            delivered: false,
            reason: `Blocked by ${node.name}: ${matchedRule.note}.`,
            totalLatencyMs: totalLatency,
            hops,
            updatedTopology: topo,
          };
        }
        hops.push({
          step: stepNum++,
          deviceId: node.id,
          deviceName: node.name,
          deviceKind: node.kind,
          action: 'firewall',
          summary: `${node.name} permitted ${protocol}${protocol !== 'ICMP' ? `/${dstPort}` : ''}`,
          detail: `Stateful inspection allowed session (${matchedRule?.note ?? 'default permit'}) and created return-state entry.`,
          l2Header: `Src ${currentSrcMac} -> Dst ${dstMac}`,
          l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
          l4Header: l4Text,
          ttl,
          latencyMs: linkLatency,
          linkId: link?.id,
        });
      }
    }

    // Did we reach final destination IP?
    if (getDeviceIps(l2.target).some((i) => i.ip === destinationIp)) {
      const lastLink = l2.links[l2.links.length - 1];
      hops.push({
        step: stepNum++,
        deviceId: l2.target.id,
        deviceName: l2.target.name,
        deviceKind: l2.target.kind,
        action: 'deliver',
        summary: `Delivered to ${l2.target.name} (${destinationIp})`,
        detail: `${l2.target.name} verified Ethernet FCS, stripped L2/L3 headers, and handed ${protocol} payload to the listening socket. Round-trip estimate ~${(totalLatency * 2).toFixed(1)} ms.`,
        l2Header: `Src ${currentSrcMac} -> Dst ${dstMac}`,
        l3Header: `IPv4 ${srcDev.ip} -> ${destinationIp} (TTL=${ttl})`,
        l4Header: protocol === 'ICMP' ? 'ICMP Echo Reply (Type 0)' : `${protocol} Port ${dstPort} ACK`,
        ttl,
        vlan: l2.target.vlan,
        latencyMs: lastLink ? lastLink.latencyMs : 1,
        linkId: lastLink?.id,
      });
      return {
        delivered: true,
        reason: `Packet delivered to ${l2.target.name} (${destinationIp}) in ${hops.length} steps (${totalLatency.toFixed(1)} ms one-way).`,
        totalLatencyMs: totalLatency,
        hops,
        updatedTopology: topo,
      };
    }

    // Otherwise we landed on a next-hop router; continue L3 forwarding loop
    currentId = l2.target.id;
  }

  return {
    delivered: false,
    reason: 'Maximum hop limit exceeded.',
    totalLatencyMs: totalLatency,
    hops,
    updatedTopology: topo,
  };
}

export interface TerminalOutput {
  lines: string[];
  clear?: boolean;
  updatedTopology?: NetworkTopology;
}

export function executeTerminalCommand(
  rawCmd: string,
  topology: NetworkTopology,
  activeDeviceId: string
): TerminalOutput {
  const trimmed = rawCmd.trim();
  if (!trimmed) return { lines: [] };
  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg1 = parts[1] ?? '';
  const arg2 = parts[2] ?? '';

  const host = topology.devices.find((d) => d.id === activeDeviceId) ?? topology.devices.find((d) => Boolean(d.ip)) ?? topology.devices[0];
  if (!host) {
    return { lines: ['No active host found in topology. Add a PC or Server first.'] };
  }

  const resolveDomain = (target: string): { ip: string | null; dnsName?: string } => {
    if (parseIpv4ToInt(target) !== null) return { ip: target };
    const dnsDev = topology.devices.find((d) => d.dnsRecords && d.dnsRecords[target.toLowerCase()]);
    if (dnsDev && dnsDev.dnsRecords) {
      return { ip: dnsDev.dnsRecords[target.toLowerCase()], dnsName: dnsDev.name };
    }
    const builtin: Record<string, string> = {
      'netlab.academy': '93.184.216.34',
      'web.corp.local': topology.devices.find((d) => d.kind === 'server')?.ip || '10.0.2.10',
      'dns.corp.local': topology.devices.find((d) => d.kind === 'dns')?.ip || '10.0.2.53',
      'gateway.local': host.gateway || '192.168.1.1',
    };
    if (builtin[target.toLowerCase()]) {
      return { ip: builtin[target.toLowerCase()], dnsName: 'Resolver' };
    }
    return { ip: null };
  };

  if (cmd === 'clear') {
    return { lines: [], clear: true };
  }

  if (cmd === 'help') {
    return {
      lines: [
        'NETLAB SIMULATED NETWORK SHELL (context-aware against active topology)',
        'Available commands:',
        '  ping <ip|host>        Send simulated ICMP Echo packets across topology',
        '  traceroute <ip|host>  Trace Layer 3 hops and latency (alias: tracert)',
        '  ip addr | ipconfig    Show active host IP, CIDR, MAC, VLAN & gateway',
        '  ip route              Display routing table (host or router)',
        '  arp [-a]              Inspect ARP IP-to-MAC cache table',
        '  nslookup <domain>     Query simulated DNS server for A/AAAA records',
        '  dig <domain>          Detailed DNS query with authority & TTL section',
        '  netstat | ss          List active TCP/UDP sockets & listening ports',
        '  curl <host>           Simulate HTTP/1.1 GET request & status headers',
        '  hostname              Print current simulated host identifier',
        '  whois <domain|ip>     Display educational WHOIS / ASN registration info',
        '  clear                 Clear terminal output',
      ],
    };
  }

  if (cmd === 'hostname') {
    return { lines: [`${host.name.toLowerCase().replace(/\s+/g, '-')}.netlab.local`] };
  }

  if (cmd === 'ipconfig' || (cmd === 'ip' && (arg1 === 'addr' || arg1 === 'a' || arg1 === ''))) {
    const sub = calculateSubnet(host.ip || '0.0.0.0', host.cidr);
    const lines = [
      `Interface eth0 (${host.name}) — State: UP`,
      `  link/ether ${host.mac} brd ff:ff:ff:ff:ff:ff  vlan ${host.vlan}`,
      `  inet ${host.ip || 'unassigned'}/${host.cidr}  mask ${sub.subnetMask}  brd ${sub.broadcastAddress}`,
      `  default gateway: ${host.gateway || 'none'}`,
      `  dns resolver:    ${host.dnsServer || '8.8.8.8'}`,
    ];
    if (host.secondaryIp) {
      lines.push(`Interface eth1 — inet ${host.secondaryIp}/${host.secondaryCidr}  mac ${host.secondaryMac || host.mac}`);
    }
    return { lines };
  }

  if (cmd === 'ip' && (arg1 === 'route' || arg1 === 'r')) {
    const sub = calculateSubnet(host.ip || '0.0.0.0', host.cidr);
    const lines = [`Routing Table for ${host.name}:`];
    if (sub.valid) {
      lines.push(`  ${sub.networkAddress}/${host.cidr} dev eth0 proto kernel scope link src ${host.ip}`);
    }
    if (host.secondaryIp && host.secondaryCidr !== undefined) {
      const sub2 = calculateSubnet(host.secondaryIp, host.secondaryCidr);
      if (sub2.valid) {
        lines.push(`  ${sub2.networkAddress}/${host.secondaryCidr} dev eth1 proto kernel scope link src ${host.secondaryIp}`);
      }
    }
    if (host.gateway) {
      lines.push(`  default via ${host.gateway} dev eth0 metric 100`);
    }
    for (const r of host.routes) {
      lines.push(`  ${r.destination}/${r.cidr} via ${r.nextHop} metric ${r.metric}`);
    }
    return { lines };
  }

  if (cmd === 'arp') {
    if (host.arpTable.length === 0) {
      return {
        lines: [
          `ARP table for ${host.name} is empty.`,
          'Tip: Run `ping <ip>` first to trigger ARP Who-has resolution.',
        ],
      };
    }
    return {
      lines: [
        `Address           HWtype  HWaddress          Iface`,
        ...host.arpTable.map((e) => `${e.ip.padEnd(17)} ether   ${e.mac}  eth0`),
      ],
    };
  }

  if (cmd === 'ping') {
    if (!arg1) return { lines: ['Usage: ping <ipv4-address or hostname>'] };
    const resolved = resolveDomain(arg1);
    if (!resolved.ip) {
      return { lines: [`ping: cannot resolve ${arg1}: Unknown host (NXDOMAIN)`] };
    }
    const sim = simulatePacket(topology, host.id, resolved.ip, 'ICMP');
    if (!sim.delivered) {
      return {
        lines: [
          `PING ${arg1} (${resolved.ip}) 56(84) bytes of data.`,
          `From ${host.ip} icmp_seq=1 ${sim.reason}`,
          `From ${host.ip} icmp_seq=2 ${sim.reason}`,
          `--- ${arg1} ping statistics ---`,
          `2 packets transmitted, 0 received, 100% packet loss`,
        ],
        updatedTopology: sim.updatedTopology,
      };
    }
    const rtt = Math.max(0.8, sim.totalLatencyMs * 2);
    const finalTtl = sim.hops[sim.hops.length - 1]?.ttl ?? 64;
    return {
      lines: [
        `PING ${arg1} (${resolved.ip}) 56(84) bytes of data.`,
        `64 bytes from ${resolved.ip}: icmp_seq=1 ttl=${finalTtl} time=${(rtt + 0.4).toFixed(1)} ms`,
        `64 bytes from ${resolved.ip}: icmp_seq=2 ttl=${finalTtl} time=${rtt.toFixed(1)} ms`,
        `64 bytes from ${resolved.ip}: icmp_seq=3 ttl=${finalTtl} time=${(rtt + 0.1).toFixed(1)} ms`,
        `--- ${arg1} ping statistics ---`,
        `3 packets transmitted, 3 received, 0% packet loss, avg rtt=${(rtt + 0.17).toFixed(1)} ms`,
      ],
      updatedTopology: sim.updatedTopology,
    };
  }

  if (cmd === 'traceroute' || cmd === 'tracert') {
    if (!arg1) return { lines: ['Usage: traceroute <ipv4-address or hostname>'] };
    const resolved = resolveDomain(arg1);
    if (!resolved.ip) {
      return { lines: [`traceroute: unknown host ${arg1}`] };
    }
    const sim = simulatePacket(topology, host.id, resolved.ip, 'ICMP');
    const l3Hops = sim.hops.filter((h) => h.action === 'route' || h.action === 'deliver' || h.action === 'drop');
    const lines = [`traceroute to ${arg1} (${resolved.ip}), 30 hops max, 60 byte packets`];
    if (l3Hops.length === 0) {
      lines.push(' 1  * * * Request timed out');
    } else {
      l3Hops.forEach((h, idx) => {
        const dev = topology.devices.find((d) => d.id === h.deviceId);
        const hopIp = dev?.ip || '*';
        if (h.action === 'drop') {
          lines.push(` ${idx + 1}  ${h.deviceName} (${hopIp})  !N (${h.summary})`);
        } else {
          const ms = Math.max(0.5, (idx + 1) * 1.4 + h.latencyMs);
          lines.push(` ${idx + 1}  ${h.deviceName} (${hopIp})  ${ms.toFixed(1)} ms  ${(ms + 0.2).toFixed(1)} ms`);
        }
      });
    }
    return { lines, updatedTopology: sim.updatedTopology };
  }

  if (cmd === 'nslookup' || cmd === 'dig') {
    if (!arg1) return { lines: [`Usage: ${cmd} <domain>`] };
    const resolved = resolveDomain(arg1);
    const dnsIp = host.dnsServer || '10.0.2.53';
    if (!resolved.ip) {
      return {
        lines: [
          `Server:  ${dnsIp}`,
          `Address: ${dnsIp}#53`,
          `** server can't find ${arg1}: NXDOMAIN`,
        ],
      };
    }
    if (cmd === 'dig') {
      return {
        lines: [
          `; <<>> NetLab DiG 9.18 <<>> ${arg1}`,
          `;; flags: qr rd ra; QUERY: 1, ANSWER: 1, AUTHORITY: 0, ADDITIONAL: 0`,
          `;; QUESTION SECTION:`,
          `;${arg1}.                     IN      A`,
          `;; ANSWER SECTION:`,
          `${arg1}.              300     IN      A       ${resolved.ip}`,
          `;; Query time: 14 msec  |  SERVER: ${dnsIp}#53(UDP)`,
        ],
      };
    }
    return {
      lines: [
        `Server:         ${dnsIp}`,
        `Address:        ${dnsIp}#53`,
        `Non-authoritative answer:`,
        `Name:   ${arg1}`,
        `Address: ${resolved.ip}`,
      ],
    };
  }

  if (cmd === 'netstat' || cmd === 'ss') {
    return {
      lines: [
        'Proto  Local Address          Foreign Address        State',
        `tcp    ${host.ip}:443            0.0.0.0:*              LISTEN`,
        `tcp    ${host.ip}:22             0.0.0.0:*              LISTEN`,
        `tcp    ${host.ip}:51420          10.0.2.10:443          ESTABLISHED`,
        `udp    ${host.ip}:68             0.0.0.0:*              BOUND (DHCP)`,
      ],
    };
  }

  if (cmd === 'curl') {
    if (!arg1) return { lines: ['Usage: curl <host|ip> [port]'] };
    const cleanHost = arg1.replace(/^https?:\/\//, '').split('/')[0];
    const port = arg2 ? Number(arg2) : arg1.startsWith('https://') ? 443 : 80;
    const resolved = resolveDomain(cleanHost);
    if (!resolved.ip) {
      return { lines: [`curl: (6) Could not resolve host: ${cleanHost}`] };
    }
    const sim = simulatePacket(topology, host.id, resolved.ip, 'TCP', port);
    if (!sim.delivered) {
      return {
        lines: [`curl: (7) Failed to connect to ${cleanHost} (${resolved.ip}) port ${port}: ${sim.reason}`],
        updatedTopology: sim.updatedTopology,
      };
    }
    return {
      lines: [
        `* Connected to ${cleanHost} (${resolved.ip}) port ${port} via TCP 3-way handshake`,
        `> GET / HTTP/1.1`,
        `> Host: ${cleanHost}`,
        `< HTTP/1.1 200 OK`,
        `< Content-Type: application/json`,
        `< Server: NetLab-Edge/1.0`,
        `{"status":"ok","node":"${resolved.ip}","rtt_ms":${(sim.totalLatencyMs * 2).toFixed(1)}}`,
      ],
      updatedTopology: sim.updatedTopology,
    };
  }

  if (cmd === 'whois') {
    if (!arg1) return { lines: ['Usage: whois <domain|ip>'] };
    return {
      lines: [
        `% Simulated WHOIS / RIR Database for ${arg1}`,
        `NetName:        NETLAB-ACADEMY-LAB`,
        `Organization:   NetLab Educational Autonomous System (AS64512)`,
        `CIDR:           10.0.0.0/8, 192.168.0.0/16`,
        `Status:         RFC 1918 Private / Educational Lab Space`,
      ],
    };
  }

  return {
    lines: [`sh: ${cmd}: command not found. Type 'help' to see supported networking commands.`],
  };
}

export const PRESET_TOPOLOGIES: NetworkTopology[] = [
  {
    id: 'multi-router-wan',
    name: 'Enterprise Campus & DMZ',
    description: 'Two routed subnets separated by a core router and stateful firewall. Practice ARP, L2 switching, L3 longest-prefix routing, and ACL rules.',
    devices: [
      {
        id: 'pc-1',
        name: 'Workstation A',
        kind: 'pc',
        x: 90,
        y: 120,
        ip: '192.168.10.10',
        cidr: 24,
        mac: 'AA:BB:CC:00:01:10',
        gateway: '192.168.10.1',
        vlan: 10,
        dnsServer: '10.0.2.53',
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'pc-2',
        name: 'Workstation B',
        kind: 'pc',
        x: 90,
        y: 310,
        ip: '192.168.10.20',
        cidr: 24,
        mac: 'AA:BB:CC:00:01:20',
        gateway: '192.168.10.1',
        vlan: 10,
        dnsServer: '10.0.2.53',
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'sw-1',
        name: 'Access Switch 1',
        kind: 'switch',
        x: 280,
        y: 215,
        ip: '',
        cidr: 24,
        mac: '00:1A:2B:00:00:01',
        gateway: '',
        vlan: 10,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'rtr-1',
        name: 'Core Router R1',
        kind: 'router',
        x: 470,
        y: 215,
        ip: '192.168.10.1',
        cidr: 24,
        mac: '00:50:56:AA:00:01',
        secondaryIp: '10.0.2.1',
        secondaryCidr: 24,
        secondaryMac: '00:50:56:AA:00:02',
        gateway: '',
        vlan: 10,
        routes: [{ destination: '0.0.0.0', cidr: 0, nextHop: '10.0.2.1', metric: 10 }],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'fw-1',
        name: 'DMZ Firewall',
        kind: 'firewall',
        x: 655,
        y: 215,
        ip: '10.0.2.2',
        cidr: 24,
        mac: '00:50:56:FF:00:01',
        gateway: '10.0.2.1',
        vlan: 20,
        routes: [],
        macTable: [],
        arpTable: [],
        firewallRules: [
          { id: 'r1', action: 'allow', protocol: 'ICMP', note: 'Allow diagnostic ping' },
          { id: 'r2', action: 'allow', protocol: 'TCP', port: 443, note: 'Allow HTTPS to Web Server' },
          { id: 'r3', action: 'allow', protocol: 'TCP', port: 80, note: 'Allow HTTP to Web Server' },
          { id: 'r4', action: 'deny', protocol: 'TCP', port: 23, note: 'Block insecure Telnet (port 23)' },
        ],
      },
      {
        id: 'srv-1',
        name: 'Web Server',
        kind: 'server',
        x: 840,
        y: 120,
        ip: '10.0.2.10',
        cidr: 24,
        mac: 'DE:AD:BE:EF:02:10',
        gateway: '10.0.2.1',
        vlan: 20,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'dns-1',
        name: 'DNS Resolver',
        kind: 'dns',
        x: 840,
        y: 310,
        ip: '10.0.2.53',
        cidr: 24,
        mac: 'DE:AD:BE:EF:02:53',
        gateway: '10.0.2.1',
        vlan: 20,
        routes: [],
        macTable: [],
        arpTable: [],
        dnsRecords: {
          'web.corp.local': '10.0.2.10',
          'app.netlab.local': '10.0.2.10',
          'dns.corp.local': '10.0.2.53',
        },
      },
    ],
    links: [
      { id: 'l1', from: 'pc-1', to: 'sw-1', up: true, mode: 'access', vlan: 10, latencyMs: 0.8 },
      { id: 'l2', from: 'pc-2', to: 'sw-1', up: true, mode: 'access', vlan: 10, latencyMs: 0.8 },
      { id: 'l3', from: 'sw-1', to: 'rtr-1', up: true, mode: 'trunk', vlan: 10, latencyMs: 1.2 },
      { id: 'l4', from: 'rtr-1', to: 'fw-1', up: true, mode: 'trunk', vlan: 20, latencyMs: 1.5 },
      { id: 'l5', from: 'fw-1', to: 'srv-1', up: true, mode: 'access', vlan: 20, latencyMs: 1.0 },
      { id: 'l6', from: 'fw-1', to: 'dns-1', up: true, mode: 'access', vlan: 20, latencyMs: 1.0 },
    ],
  },
  {
    id: 'vlan-office',
    name: 'VLAN Segmented Switch',
    description: 'Observe Layer 2 broadcast isolation between VLAN 10 (Engineering) and VLAN 20 (Finance) on the same physical switch.',
    devices: [
      {
        id: 'eng-1',
        name: 'Eng Laptop 1',
        kind: 'pc',
        x: 130,
        y: 110,
        ip: '10.10.10.11',
        cidr: 24,
        mac: 'AA:10:10:00:00:11',
        gateway: '10.10.10.1',
        vlan: 10,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'eng-2',
        name: 'Eng Laptop 2',
        kind: 'pc',
        x: 130,
        y: 310,
        ip: '10.10.10.12',
        cidr: 24,
        mac: 'AA:10:10:00:00:12',
        gateway: '10.10.10.1',
        vlan: 10,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'sw-core',
        name: 'Managed Switch',
        kind: 'switch',
        x: 440,
        y: 210,
        ip: '',
        cidr: 24,
        mac: '00:1B:44:11:3A:B7',
        gateway: '',
        vlan: 1,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'fin-1',
        name: 'Finance PC',
        kind: 'pc',
        x: 750,
        y: 110,
        ip: '10.10.10.25',
        cidr: 24,
        mac: 'BB:20:20:00:00:25',
        gateway: '10.10.10.1',
        vlan: 20,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'eng-srv',
        name: 'Git Server',
        kind: 'server',
        x: 750,
        y: 310,
        ip: '10.10.10.50',
        cidr: 24,
        mac: 'AA:10:10:00:00:50',
        gateway: '10.10.10.1',
        vlan: 10,
        routes: [],
        macTable: [],
        arpTable: [],
      },
    ],
    links: [
      { id: 'v1', from: 'eng-1', to: 'sw-core', up: true, mode: 'access', vlan: 10, latencyMs: 0.5 },
      { id: 'v2', from: 'eng-2', to: 'sw-core', up: true, mode: 'access', vlan: 10, latencyMs: 0.5 },
      { id: 'v3', from: 'fin-1', to: 'sw-core', up: true, mode: 'access', vlan: 20, latencyMs: 0.5 },
      { id: 'v4', from: 'eng-srv', to: 'sw-core', up: true, mode: 'access', vlan: 10, latencyMs: 0.5 },
    ],
  },
  {
    id: 'home-lan',
    name: 'Simple Home LAN',
    description: 'Flat /24 local area network connected through a single Ethernet switch. Ideal for watching MAC learning and ARP from scratch.',
    devices: [
      {
        id: 'h-pc1',
        name: 'Laptop',
        kind: 'pc',
        x: 150,
        y: 140,
        ip: '192.168.1.10',
        cidr: 24,
        mac: '12:34:56:78:9A:01',
        gateway: '192.168.1.1',
        vlan: 1,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'h-sw',
        name: 'Home Switch',
        kind: 'switch',
        x: 440,
        y: 210,
        ip: '',
        cidr: 24,
        mac: '12:34:56:00:00:01',
        gateway: '',
        vlan: 1,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'h-nas',
        name: 'Home NAS',
        kind: 'server',
        x: 730,
        y: 140,
        ip: '192.168.1.50',
        cidr: 24,
        mac: '12:34:56:78:9A:50',
        gateway: '192.168.1.1',
        vlan: 1,
        routes: [],
        macTable: [],
        arpTable: [],
      },
      {
        id: 'h-rtr',
        name: 'ISP Router',
        kind: 'router',
        x: 730,
        y: 300,
        ip: '192.168.1.1',
        cidr: 24,
        mac: '12:34:56:00:00:FE',
        gateway: '',
        vlan: 1,
        routes: [],
        macTable: [],
        arpTable: [],
      },
    ],
    links: [
      { id: 'hl1', from: 'h-pc1', to: 'h-sw', up: true, mode: 'access', vlan: 1, latencyMs: 0.4 },
      { id: 'hl2', from: 'h-sw', to: 'h-nas', up: true, mode: 'access', vlan: 1, latencyMs: 0.4 },
      { id: 'hl3', from: 'h-sw', to: 'h-rtr', up: true, mode: 'access', vlan: 1, latencyMs: 0.6 },
    ],
  },
];
