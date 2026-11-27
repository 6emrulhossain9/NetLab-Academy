export interface SubnetResult {
  valid: boolean;
  error?: string;
  ip: string;
  cidr: number;
  subnetMask: string;
  wildcardMask: string;
  networkAddress: string;
  broadcastAddress: string;
  firstUsable: string;
  lastUsable: string;
  totalAddresses: number;
  usableHosts: number;
  ipBinary: string;
  maskBinary: string;
  networkBinary: string;
  broadcastBinary: string;
  ipHex: string;
  ipClass: string;
  addressScope: string;
  steps: { title: string; detail: string }[];
}

export interface VlsmRequirement {
  id: string;
  name: string;
  hostsNeeded: number;
}

export interface VlsmAllocation {
  id: string;
  name: string;
  hostsNeeded: number;
  allocatedCidr: number;
  subnetMask: string;
  networkAddress: string;
  firstUsable: string;
  lastUsable: string;
  broadcastAddress: string;
  usableHosts: number;
  totalAddresses: number;
  wastedHosts: number;
  utilizationPct: number;
}

export interface VlsmResult {
  valid: boolean;
  error?: string;
  baseNetwork: string;
  baseCidr: number;
  totalSpace: number;
  usedSpace: number;
  remainingSpace: number;
  allocations: VlsmAllocation[];
}

export interface Ipv6Result {
  valid: boolean;
  error?: string;
  input: string;
  expanded: string;
  compressed: string;
  prefixLength: number;
  addressType: string;
  binaryPrefix: string;
  networkPrefix: string;
}

export function parseIpv4ToInt(ip: string): number | null {
  const trimmed = ip.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 4) return null;
  let result = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    if (part.length > 1 && part.startsWith('0')) return null;
    const num = Number(part);
    if (num < 0 || num > 255) return null;
    result = ((result << 8) | num) >>> 0;
  }
  return result >>> 0;
}

export function intToIpv4(num: number): string {
  const u = num >>> 0;
  return [
    (u >>> 24) & 255,
    (u >>> 16) & 255,
    (u >>> 8) & 255,
    u & 255,
  ].join('.');
}

export function intToBinaryDotted(num: number): string {
  const u = num >>> 0;
  return [
    ((u >>> 24) & 255).toString(2).padStart(8, '0'),
    ((u >>> 16) & 255).toString(2).padStart(8, '0'),
    ((u >>> 8) & 255).toString(2).padStart(8, '0'),
    (u & 255).toString(2).padStart(8, '0'),
  ].join('.');
}

export function intToHex(num: number): string {
  return '0x' + (num >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function cidrToMaskInt(cidr: number): number {
  if (cidr <= 0) return 0;
  if (cidr >= 32) return 0xffffffff >>> 0;
  return (0xffffffff << (32 - cidr)) >>> 0;
}

export function classifyIpv4(ipInt: number): { ipClass: string; addressScope: string } {
  const first = (ipInt >>> 24) & 255;
  const second = (ipInt >>> 16) & 255;

  let ipClass = 'Class E (Experimental)';
  if (first < 128) ipClass = 'Class A (0.0.0.0 – 127.255.255.255)';
  else if (first < 192) ipClass = 'Class B (128.0.0.0 – 191.255.255.255)';
  else if (first < 224) ipClass = 'Class C (192.0.0.0 – 223.255.255.255)';
  else if (first < 240) ipClass = 'Class D (Multicast 224.0.0.0/4)';

  let addressScope = 'Public Routable (Global)';
  if (first === 10) addressScope = 'Private RFC 1918 (10.0.0.0/8)';
  else if (first === 172 && second >= 16 && second <= 31) addressScope = 'Private RFC 1918 (172.16.0.0/12)';
  else if (first === 192 && second === 168) addressScope = 'Private RFC 1918 (192.168.0.0/16)';
  else if (first === 127) addressScope = 'Loopback RFC 1122 (127.0.0.0/8)';
  else if (first === 169 && second === 254) addressScope = 'Link-Local / APIPA RFC 3927 (169.254.0.0/16)';
  else if (first === 100 && second >= 64 && second <= 127) addressScope = 'Shared CGNAT RFC 6598 (100.64.0.0/10)';
  else if (first >= 224 && first <= 239) addressScope = 'Multicast RFC 5771 (224.0.0.0/4)';
  else if (first === 0) addressScope = 'Unspecified / This Network (0.0.0.0/8)';
  else if (first >= 240) addressScope = 'Reserved / Experimental (240.0.0.0/4)';

  return { ipClass, addressScope };
}

export function calculateSubnet(ipInput: string, cidrInput: number): SubnetResult {
  const emptyError = (msg: string): SubnetResult => ({
    valid: false,
    error: msg,
    ip: ipInput,
    cidr: cidrInput,
    subnetMask: '—',
    wildcardMask: '—',
    networkAddress: '—',
    broadcastAddress: '—',
    firstUsable: '—',
    lastUsable: '—',
    totalAddresses: 0,
    usableHosts: 0,
    ipBinary: '',
    maskBinary: '',
    networkBinary: '',
    broadcastBinary: '',
    ipHex: '',
    ipClass: '—',
    addressScope: '—',
    steps: [],
  });

  const ipInt = parseIpv4ToInt(ipInput);
  if (ipInt === null) {
    return emptyError('Enter a valid IPv4 address with 4 octets between 0 and 255 (e.g. 192.168.10.45).');
  }
  if (!Number.isInteger(cidrInput) || cidrInput < 0 || cidrInput > 32) {
    return emptyError('CIDR prefix length must be an integer between /0 and /32.');
  }

  const maskInt = cidrToMaskInt(cidrInput);
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const hostBits = 32 - cidrInput;
  const totalAddresses = Math.pow(2, hostBits);

  let usableHosts: number;
  let firstUsableInt: number;
  let lastUsableInt: number;

  if (cidrInput === 32) {
    usableHosts = 1;
    firstUsableInt = networkInt;
    lastUsableInt = networkInt;
  } else if (cidrInput === 31) {
    // RFC 3021 point-to-point link
    usableHosts = 2;
    firstUsableInt = networkInt;
    lastUsableInt = broadcastInt;
  } else {
    usableHosts = Math.max(0, totalAddresses - 2);
    firstUsableInt = (networkInt + 1) >>> 0;
    lastUsableInt = (broadcastInt - 1) >>> 0;
  }

  const { ipClass, addressScope } = classifyIpv4(ipInt);

  const steps = [
    {
      title: '1. Convert IPv4 & Prefix to 32-bit Binary',
      detail: `${intToIpv4(ipInt)} = ${intToBinaryDotted(ipInt)}. Prefix /${cidrInput} locks the first ${cidrInput} bits as the Network portion and leaves ${hostBits} bits for Hosts.`,
    },
    {
      title: '2. Derive Subnet Mask & Wildcard Mask',
      detail: `Set the leading ${cidrInput} bits to 1 → ${intToIpv4(maskInt)}. Invert every bit for the ACL/OSPF wildcard mask → ${intToIpv4(wildcardInt)}.`,
    },
    {
      title: '3. Bitwise AND for Network Address',
      detail: `${intToIpv4(ipInt)} AND ${intToIpv4(maskInt)} = ${intToIpv4(networkInt)} (all host bits zeroed).`,
    },
    {
      title: '4. Bitwise OR with Wildcard for Broadcast',
      detail: `${intToIpv4(networkInt)} OR ${intToIpv4(wildcardInt)} = ${intToIpv4(broadcastInt)} (all host bits set to 1).`,
    },
    {
      title: '5. Compute Usable Host Range',
      detail:
        cidrInput === 32
          ? 'A /32 host route identifies a single interface address (1 host).'
          : cidrInput === 31
            ? 'RFC 3021 allows /31 on point-to-point router links with both addresses usable (2 hosts).'
            : `2^${hostBits} = ${totalAddresses.toLocaleString()} total addresses minus 2 (network + broadcast) = ${usableHosts.toLocaleString()} usable hosts (${intToIpv4(firstUsableInt)} – ${intToIpv4(lastUsableInt)}).`,
    },
  ];

  return {
    valid: true,
    ip: intToIpv4(ipInt),
    cidr: cidrInput,
    subnetMask: intToIpv4(maskInt),
    wildcardMask: intToIpv4(wildcardInt),
    networkAddress: intToIpv4(networkInt),
    broadcastAddress: intToIpv4(broadcastInt),
    firstUsable: intToIpv4(firstUsableInt),
    lastUsable: intToIpv4(lastUsableInt),
    totalAddresses,
    usableHosts,
    ipBinary: intToBinaryDotted(ipInt),
    maskBinary: intToBinaryDotted(maskInt),
    networkBinary: intToBinaryDotted(networkInt),
    broadcastBinary: intToBinaryDotted(broadcastInt),
    ipHex: intToHex(ipInt),
    ipClass,
    addressScope,
    steps,
  };
}

export function calculateVlsm(
  baseIp: string,
  baseCidr: number,
  requirements: VlsmRequirement[]
): VlsmResult {
  const base = calculateSubnet(baseIp, baseCidr);
  if (!base.valid) {
    return {
      valid: false,
      error: base.error,
      baseNetwork: baseIp,
      baseCidr,
      totalSpace: 0,
      usedSpace: 0,
      remainingSpace: 0,
      allocations: [],
    };
  }

  const validReqs = requirements.filter((r) => r.hostsNeeded > 0);
  if (validReqs.length === 0) {
    return {
      valid: false,
      error: 'Add at least one subnet requirement with 1 or more hosts.',
      baseNetwork: base.networkAddress,
      baseCidr,
      totalSpace: base.totalAddresses,
      usedSpace: 0,
      remainingSpace: base.totalAddresses,
      allocations: [],
    };
  }

  // VLSM best practice: sort largest host requirement first to guarantee alignment
  const sorted = [...validReqs].sort((a, b) => b.hostsNeeded - a.hostsNeeded);
  const baseNetInt = parseIpv4ToInt(base.networkAddress)!;
  const baseBroadcastInt = parseIpv4ToInt(base.broadcastAddress)!;

  let cursor = baseNetInt;
  const allocations: VlsmAllocation[] = [];
  let usedSpace = 0;

  for (const req of sorted) {
    const neededTotal = req.hostsNeeded + 2;
    const hostBits = Math.max(2, Math.ceil(Math.log2(neededTotal)));
    const blockSize = Math.pow(2, hostBits);
    const allocatedCidr = 32 - hostBits;

    // Align cursor to blockSize boundary
    const offset = cursor - baseNetInt;
    const alignedOffset = Math.ceil(offset / blockSize) * blockSize;
    const subNetInt = (baseNetInt + alignedOffset) >>> 0;
    const subBroadcastInt = (subNetInt + blockSize - 1) >>> 0;

    if (subBroadcastInt > baseBroadcastInt || subNetInt < baseNetInt) {
      return {
        valid: false,
        error: `Address space exhausted while allocating "${req.name}" (${req.hostsNeeded} hosts). Increase the parent block size (smaller CIDR prefix).`,
        baseNetwork: base.networkAddress,
        baseCidr,
        totalSpace: base.totalAddresses,
        usedSpace,
        remainingSpace: Math.max(0, base.totalAddresses - usedSpace),
        allocations,
      };
    }

    const usableHosts = blockSize - 2;
    const wastedHosts = usableHosts - req.hostsNeeded;
    allocations.push({
      id: req.id,
      name: req.name,
      hostsNeeded: req.hostsNeeded,
      allocatedCidr,
      subnetMask: intToIpv4(cidrToMaskInt(allocatedCidr)),
      networkAddress: intToIpv4(subNetInt),
      firstUsable: intToIpv4((subNetInt + 1) >>> 0),
      lastUsable: intToIpv4((subBroadcastInt - 1) >>> 0),
      broadcastAddress: intToIpv4(subBroadcastInt),
      usableHosts,
      totalAddresses: blockSize,
      wastedHosts,
      utilizationPct: Math.round((req.hostsNeeded / usableHosts) * 100),
    });

    usedSpace += blockSize;
    cursor = (subBroadcastInt + 1) >>> 0;
  }

  return {
    valid: true,
    baseNetwork: base.networkAddress,
    baseCidr,
    totalSpace: base.totalAddresses,
    usedSpace,
    remainingSpace: Math.max(0, base.totalAddresses - usedSpace),
    allocations,
  };
}

export function isIpInSubnet(ip: string, network: string, cidr: number): boolean {
  const ipInt = parseIpv4ToInt(ip);
  const netInt = parseIpv4ToInt(network);
  if (ipInt === null || netInt === null) return false;
  const mask = cidrToMaskInt(cidr);
  return ((ipInt & mask) >>> 0) === ((netInt & mask) >>> 0);
}

export function analyzeIpv6(input: string): Ipv6Result {
  const trimmed = input.trim();
  const [addrPart, prefixStr] = trimmed.split('/');
  const prefixLength = prefixStr !== undefined ? Number(prefixStr) : 64;

  const fail = (error: string): Ipv6Result => ({
    valid: false,
    error,
    input,
    expanded: '—',
    compressed: '—',
    prefixLength: 64,
    addressType: '—',
    binaryPrefix: '',
    networkPrefix: '—',
  });

  if (!addrPart) return fail('Enter an IPv6 address (e.g. 2001:db8:85a3::8a2e:370:7334/64).');
  if (!Number.isInteger(prefixLength) || prefixLength < 0 || prefixLength > 128) {
    return fail('IPv6 prefix length must be between /0 and /128.');
  }

  const doubleColonParts = addrPart.split('::');
  if (doubleColonParts.length > 2) {
    return fail('IPv6 address can contain at most one "::" zero-compression marker.');
  }

  let groups: string[] = [];
  if (doubleColonParts.length === 2) {
    const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
    const right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 1) {
      return fail('Too many 16-bit hextets for "::" compression.');
    }
    groups = [...left, ...Array(missing).fill('0'), ...right];
  } else {
    groups = addrPart.split(':');
    if (groups.length !== 8) {
      return fail('Uncompressed IPv6 addresses must have exactly 8 colon-separated hextets.');
    }
  }

  const expandedGroups: string[] = [];
  for (const g of groups) {
    if (!/^[0-9a-fA-F]{1,4}$/.test(g)) {
      return fail(`Invalid hexadecimal hextet "${g}".`);
    }
    expandedGroups.push(g.toLowerCase().padStart(4, '0'));
  }

  const expanded = expandedGroups.join(':');

  // RFC 5952 compression: strip leading zeros, find longest run of >=2 zero groups
  const stripped = expandedGroups.map((g) => g.replace(/^0+/, '') || '0');
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;
  for (let i = 0; i < 8; i++) {
    if (stripped[i] === '0') {
      if (curStart === -1) curStart = i;
      curLen++;
      if (curLen > bestLen) {
        bestStart = curStart;
        bestLen = curLen;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }

  let compressed: string;
  if (bestLen >= 2) {
    const before = stripped.slice(0, bestStart).join(':');
    const after = stripped.slice(bestStart + bestLen).join(':');
    compressed = `${before}::${after}`;
  } else {
    compressed = stripped.join(':');
  }

  // Classify IPv6 address
  let addressType = 'Reserved / Special';
  const firstHex = parseInt(expandedGroups[0], 16);
  if (expanded === '0000:0000:0000:0000:0000:0000:0000:0000') {
    addressType = 'Unspecified Address (::/128)';
  } else if (expanded === '0000:0000:0000:0000:0000:0000:0000:0001') {
    addressType = 'Loopback Address (::1/128)';
  } else if (expanded.startsWith('2001:0db8:')) {
    addressType = 'Documentation Prefix (2001:db8::/32, RFC 3849)';
  } else if ((firstHex & 0xe000) === 0x2000) {
    addressType = 'Global Unicast Address (2000::/3)';
  } else if ((firstHex & 0xfe00) === 0xfc00) {
    addressType = 'Unique Local Address / ULA (fc00::/7, RFC 4193)';
  } else if ((firstHex & 0xffc0) === 0xfe80) {
    addressType = 'Link-Local Unicast (fe80::/10, SLAAC / NDP)';
  } else if ((firstHex & 0xff00) === 0xff00) {
    addressType = 'Multicast Address (ff00::/8)';
  }

  const binaryAll = expandedGroups
    .map((g) => parseInt(g, 16).toString(2).padStart(16, '0'))
    .join('');
  const netBin = binaryAll.slice(0, prefixLength).padEnd(128, '0');
  const netGroups: string[] = [];
  for (let i = 0; i < 8; i++) {
    netGroups.push(
      parseInt(netBin.slice(i * 16, i * 16 + 16), 2)
        .toString(16)
        .padStart(4, '0')
    );
  }

  return {
    valid: true,
    input: trimmed,
    expanded,
    compressed,
    prefixLength,
    addressType,
    binaryPrefix: binaryAll.slice(0, 32).replace(/(.{8})/g, '$1 ').trim(),
    networkPrefix: `${netGroups.slice(0, 4).join(':')}::/${prefixLength}`,
  };
}
