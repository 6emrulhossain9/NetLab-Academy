import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_TOPOLOGIES,
  cloneTopology,
  simulatePacket,
  executeTerminalCommand,
} from './networkSim';

test('Enterprise Campus routes packet across switch, router, and firewall to Web Server', () => {
  const topo = cloneTopology(PRESET_TOPOLOGIES[0]);
  const res = simulatePacket(topo, 'pc-1', '10.0.2.10', 'TCP', 443);
  assert.equal(res.delivered, true);
  assert.ok(res.hops.some((h) => h.action === 'arp'));
  assert.ok(res.hops.some((h) => h.action === 'switch-flood' || h.action === 'switch-forward'));
  assert.ok(res.hops.some((h) => h.action === 'route'));
  assert.ok(res.hops.some((h) => h.action === 'firewall'));
  assert.ok(res.hops.some((h) => h.action === 'deliver'));

  // Subsequent packet uses learned MAC table (unicast forward)
  const res2 = simulatePacket(res.updatedTopology, 'pc-1', '10.0.2.10', 'TCP', 443);
  assert.equal(res2.delivered, true);
  assert.ok(res2.hops.some((h) => h.action === 'switch-forward'));
});

test('DMZ Firewall blocks denied Telnet port 23', () => {
  const topo = cloneTopology(PRESET_TOPOLOGIES[0]);
  const res = simulatePacket(topo, 'pc-1', '10.0.2.10', 'TCP', 23);
  assert.equal(res.delivered, false);
  assert.match(res.reason, /Blocked by DMZ Firewall/i);
});

test('VLAN isolation prevents direct L2 traffic between VLAN 10 and VLAN 20', () => {
  const vlanTopo = cloneTopology(PRESET_TOPOLOGIES[1]);
  const sameVlan = simulatePacket(vlanTopo, 'eng-1', '10.10.10.50', 'ICMP');
  assert.equal(sameVlan.delivered, true);

  const crossVlan = simulatePacket(vlanTopo, 'eng-1', '10.10.10.25', 'ICMP');
  assert.equal(crossVlan.delivered, false);
  assert.match(crossVlan.reason, /VLAN mismatch/i);
});

test('Link failure drops packets cleanly', () => {
  const topo = cloneTopology(PRESET_TOPOLOGIES[2]);
  topo.links[0].up = false;
  const res = simulatePacket(topo, 'h-pc1', '192.168.1.50', 'ICMP');
  assert.equal(res.delivered, false);
});

test('Educational network terminal executes ping, traceroute, dig, and ip route', () => {
  const topo = cloneTopology(PRESET_TOPOLOGIES[0]);
  const ping = executeTerminalCommand('ping 10.0.2.10', topo, 'pc-1');
  assert.ok(ping.lines.some((l) => l.includes('0% packet loss')));

  const dig = executeTerminalCommand('dig web.corp.local', topo, 'pc-1');
  assert.ok(dig.lines.some((l) => l.includes('10.0.2.10')));

  const route = executeTerminalCommand('ip route', topo, 'pc-1');
  assert.ok(route.lines.some((l) => l.includes('default via 192.168.10.1')));

  const trace = executeTerminalCommand('traceroute 10.0.2.10', topo, 'pc-1');
  assert.ok(trace.lines.some((l) => l.includes('Core Router R1')));
});
