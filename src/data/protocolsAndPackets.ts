export interface HeaderFieldDef {
  id: string;
  name: string;
  bits: number;
  row: number;
  example: string;
  rfc: string;
  description: string;
  tone: 'green' | 'violet' | 'amber' | 'blue' | 'coral' | 'neutral';
}

export interface PacketSpec {
  id: string;
  name: string;
  layer: string;
  rfc: string;
  headerSize: string;
  summary: string;
  fields: HeaderFieldDef[];
}

export const PACKET_SPECS: PacketSpec[] = [
  {
    id: 'ethernet',
    name: 'Ethernet II Frame',
    layer: 'Layer 2 — Data Link',
    rfc: 'IEEE 802.3',
    headerSize: '14 bytes (+4B 802.1Q tag optional, +4B FCS)',
    summary: 'Carries L3 payloads across a local broadcast domain using 48-bit hardware MAC addresses.',
    fields: [
      { id: 'dst-mac', name: 'Destination MAC', bits: 16, row: 1, example: '00:50:56:AA:00:01 (48 bits)', rfc: 'IEEE 802.3', description: '6-byte hardware address of the next-hop NIC or FF:FF:FF:FF:FF:FF for broadcast.', tone: 'green' },
      { id: 'src-mac', name: 'Source MAC', bits: 16, row: 1, example: 'AA:BB:CC:00:01:10 (48 bits)', rfc: 'IEEE 802.3', description: '6-byte burned-in address (OUI + NIC specific) of the sending interface. Switches learn this on ingress.', tone: 'blue' },
      { id: 'vlan', name: '802.1Q Tag (Optional)', bits: 16, row: 2, example: 'TPID 0x8100 · VLAN ID 10 (32 bits)', rfc: 'IEEE 802.1Q', description: 'Optional 4-byte trunk tag carrying 12-bit VLAN ID (1–4094) and 3-bit CoS priority.', tone: 'violet' },
      { id: 'ethertype', name: 'EtherType', bits: 16, row: 2, example: '0x0800 (IPv4) / 0x0806 (ARP) / 0x86DD (IPv6)', rfc: 'IEEE 802.3', description: 'Identifies which Layer 3 protocol is encapsulated inside the Ethernet payload.', tone: 'amber' },
      { id: 'payload', name: 'Payload (46 – 1500 bytes MTU)', bits: 24, row: 3, example: 'Encapsulated IPv4/IPv6 Packet', rfc: 'IEEE 802.3', description: 'Carries the Layer 3 packet. Padded to 46 bytes minimum so frames meet the 64-byte minimum Ethernet size.', tone: 'neutral' },
      { id: 'fcs', name: 'FCS (CRC-32)', bits: 8, row: 3, example: '0x9A4F12C8 (32 bits)', rfc: 'IEEE 802.3', description: 'Frame Check Sequence detects bit corruption in transit; corrupted frames are silently discarded.', tone: 'coral' },
    ],
  },
  {
    id: 'ipv4',
    name: 'IPv4 Header',
    layer: 'Layer 3 — Network',
    rfc: 'RFC 791',
    headerSize: '20 bytes minimum (up to 60 bytes with options)',
    summary: 'Provides global logical addressing, fragmentation control, and hop-limit loop prevention across routed networks.',
    fields: [
      { id: 'ver', name: 'Ver', bits: 4, row: 1, example: '4 (0100)', rfc: 'RFC 791', description: 'IP version number; always 4 for IPv4.', tone: 'violet' },
      { id: 'ihl', name: 'IHL', bits: 4, row: 1, example: '5 (20 bytes)', rfc: 'RFC 791', description: 'Internet Header Length in 32-bit words (5 × 4 = 20 bytes standard).', tone: 'violet' },
      { id: 'dscp', name: 'DSCP / ECN', bits: 8, row: 1, example: 'EF (46) / Not-ECT', rfc: 'RFC 2474 / 3168', description: 'QoS Differentiated Services Code Point and Explicit Congestion Notification bits.', tone: 'amber' },
      { id: 'len', name: 'Total Length', bits: 16, row: 1, example: '60 bytes', rfc: 'RFC 791', description: 'Entire IPv4 packet size (header + payload), up to 65,535 bytes.', tone: 'neutral' },
      { id: 'id', name: 'Identification', bits: 16, row: 2, example: '0x4a2f', rfc: 'RFC 791', description: 'Groups fragments belonging to the same original datagram.', tone: 'neutral' },
      { id: 'flags', name: 'Flags', bits: 3, row: 2, example: 'DF=1 (Don’t Fragment)', rfc: 'RFC 791', description: 'Control bits: Reserved, DF (used by Path MTU Discovery), and MF (More Fragments).', tone: 'amber' },
      { id: 'frag', name: 'Fragment Offset', bits: 13, row: 2, example: '0', rfc: 'RFC 791', description: 'Position of this fragment relative to the start of the unfragmented payload (in 8-byte blocks).', tone: 'neutral' },
      { id: 'ttl', name: 'TTL', bits: 8, row: 3, example: '64 → 63 at R1', rfc: 'RFC 791', description: 'Time To Live decremented by 1 at every Layer 3 router. Dropped at 0 with ICMP Time Exceeded.', tone: 'coral' },
      { id: 'proto', name: 'Protocol', bits: 8, row: 3, example: '6 (TCP) / 17 (UDP) / 1 (ICMP)', rfc: 'IANA', description: 'Demultiplexes the payload to the correct Layer 4 protocol.', tone: 'amber' },
      { id: 'csum', name: 'Header Checksum', bits: 16, row: 3, example: '0xB861', rfc: 'RFC 791', description: 'Recomputed at every router hop because TTL changes.', tone: 'neutral' },
      { id: 'srcip', name: 'Source IPv4 Address (32 bits)', bits: 32, row: 4, example: '192.168.10.10', rfc: 'RFC 791', description: '32-bit logical address of the originating host (rewritten by NAT gateways).', tone: 'blue' },
      { id: 'dstip', name: 'Destination IPv4 Address (32 bits)', bits: 32, row: 5, example: '10.0.2.10', rfc: 'RFC 791', description: '32-bit target IP used by routers for Longest Prefix Match forwarding.', tone: 'green' },
    ],
  },
  {
    id: 'ipv6',
    name: 'IPv6 Header',
    layer: 'Layer 3 — Network',
    rfc: 'RFC 8200',
    headerSize: 'Fixed 40 bytes',
    summary: 'Streamlined fixed-length 40-byte header with 128-bit addresses, no header checksum, and extension header chaining.',
    fields: [
      { id: 'v6ver', name: 'Version', bits: 4, row: 1, example: '6 (0110)', rfc: 'RFC 8200', description: 'Always 6 for IPv6.', tone: 'violet' },
      { id: 'tc', name: 'Traffic Class', bits: 8, row: 1, example: '0x00 (DSCP + ECN)', rfc: 'RFC 8200', description: 'Equivalent to IPv4 DSCP/ECN for QoS priority.', tone: 'amber' },
      { id: 'flow', name: 'Flow Label', bits: 20, row: 1, example: '0x1A3F0', rfc: 'RFC 6437', description: 'Identifies packets belonging to the same flow for ECMP hashing without inspecting L4 ports.', tone: 'blue' },
      { id: 'plen', name: 'Payload Length', bits: 16, row: 2, example: '32 bytes', rfc: 'RFC 8200', description: 'Length of payload + extension headers following the fixed 40-byte header.', tone: 'neutral' },
      { id: 'nh', name: 'Next Header', bits: 8, row: 2, example: '6 (TCP) / 58 (ICMPv6)', rfc: 'RFC 8200', description: 'Points to either the first Extension Header or the Layer 4 transport protocol.', tone: 'amber' },
      { id: 'hl', name: 'Hop Limit', bits: 8, row: 2, example: '64', rfc: 'RFC 8200', description: 'Decremented by 1 per router hop (replaces IPv4 TTL).', tone: 'coral' },
      { id: 'v6src', name: 'Source IPv6 Address (128 bits)', bits: 32, row: 3, example: '2001:db8:10::a1', rfc: 'RFC 4291', description: '128-bit sender address (16 bytes).', tone: 'blue' },
      { id: 'v6dst', name: 'Destination IPv6 Address (128 bits)', bits: 32, row: 4, example: '2001:db8:20::443', rfc: 'RFC 4291', description: '128-bit destination address (16 bytes). Routers never fragment IPv6 packets in flight.', tone: 'green' },
    ],
  },
  {
    id: 'tcp',
    name: 'TCP Segment Header',
    layer: 'Layer 4 — Transport',
    rfc: 'RFC 9293',
    headerSize: '20 bytes minimum (up to 60 bytes with MSS/SACK/Window Scale)',
    summary: 'Connection-oriented, reliable byte stream with sequence numbers, sliding-window flow control, and congestion control.',
    fields: [
      { id: 'tsrc', name: 'Source Port', bits: 16, row: 1, example: '51420 (Ephemeral)', rfc: 'RFC 9293', description: 'Client ephemeral port (49152–65535) identifying the sending socket.', tone: 'blue' },
      { id: 'tdst', name: 'Destination Port', bits: 16, row: 1, example: '443 (HTTPS)', rfc: 'RFC 9293', description: 'Target service port on the receiving host.', tone: 'green' },
      { id: 'seq', name: 'Sequence Number (32 bits)', bits: 32, row: 2, example: 'ISN = 1,000,450', rfc: 'RFC 9293', description: 'Byte-stream offset of the first data byte in this segment (or Initial Sequence Number during SYN).', tone: 'violet' },
      { id: 'ack', name: 'Acknowledgment Number (32 bits)', bits: 32, row: 3, example: '2,048,901 (Next Expected)', rfc: 'RFC 9293', description: 'Cumulative byte number the receiver expects next when the ACK flag is set.', tone: 'violet' },
      { id: 'doff', name: 'Offset', bits: 4, row: 4, example: '5 (20B)', rfc: 'RFC 9293', description: 'TCP header length in 32-bit words.', tone: 'neutral' },
      { id: 'res', name: 'Res', bits: 4, row: 4, example: '0000', rfc: 'RFC 9293', description: 'Reserved bits for future standards.', tone: 'neutral' },
      { id: 'tflags', name: 'Control Flags (CWR..FIN)', bits: 8, row: 4, example: 'SYN=1, ACK=1', rfc: 'RFC 9293', description: '8 state bits: CWR, ECE, URG, ACK, PSH, RST, SYN, FIN.', tone: 'coral' },
      { id: 'win', name: 'Window Size', bits: 16, row: 4, example: '65,535 bytes (rwnd)', rfc: 'RFC 9293', description: 'Receiver advertised buffer capacity for flow control (multiplied by Window Scale option).', tone: 'amber' },
      { id: 'tcsum', name: 'Checksum', bits: 16, row: 5, example: '0x71E2', rfc: 'RFC 9293', description: 'End-to-end integrity check covering IP pseudo-header, TCP header, and payload.', tone: 'neutral' },
      { id: 'urg', name: 'Urgent Pointer', bits: 16, row: 5, example: '0', rfc: 'RFC 9293', description: 'Offset to urgent data when URG flag is active (rarely used in modern stacks).', tone: 'neutral' },
    ],
  },
  {
    id: 'udp',
    name: 'UDP Datagram Header',
    layer: 'Layer 4 — Transport',
    rfc: 'RFC 768',
    headerSize: 'Fixed 8 bytes',
    summary: 'Minimal, stateless, message-oriented transport ideal for DNS, DHCP, VoIP, QUIC/HTTP3, and real-time telemetry.',
    fields: [
      { id: 'usrc', name: 'Source Port', bits: 16, row: 1, example: '54912', rfc: 'RFC 768', description: 'Optional sender port for replies (0 if unused).', tone: 'blue' },
      { id: 'udst', name: 'Destination Port', bits: 16, row: 1, example: '53 (DNS) / 443 (QUIC)', rfc: 'RFC 768', description: 'Target UDP service port.', tone: 'green' },
      { id: 'ulen', name: 'Length', bits: 16, row: 2, example: '48 bytes', rfc: 'RFC 768', description: 'Total length of the 8-byte header plus datagram payload.', tone: 'amber' },
      { id: 'ucsum', name: 'Checksum', bits: 16, row: 2, example: '0x3F90', rfc: 'RFC 768', description: 'Optional in IPv4, mandatory in IPv6, covers pseudo-header + UDP header + data.', tone: 'violet' },
    ],
  },
  {
    id: 'icmp',
    name: 'ICMPv4 Control Message',
    layer: 'Layer 3 — Control Plane',
    rfc: 'RFC 792',
    headerSize: '8 bytes header + diagnostic data',
    summary: 'Reports routing errors (Unreachable, Time Exceeded) and powers ping / traceroute diagnostics.',
    fields: [
      { id: 'itype', name: 'Type', bits: 8, row: 1, example: '8 (Echo Req) / 0 (Reply) / 3 (Unreach) / 11 (TTL)', rfc: 'RFC 792', description: 'Categorizes the control or error message.', tone: 'coral' },
      { id: 'icode', name: 'Code', bits: 8, row: 1, example: '0 (Net Unreach) / 1 (Host Unreach) / 3 (Port)', rfc: 'RFC 792', description: 'Provides granular subtype within the ICMP Type.', tone: 'amber' },
      { id: 'icsum', name: 'Checksum', bits: 16, row: 1, example: '0x4D5A', rfc: 'RFC 792', description: 'Covers the entire ICMP message.', tone: 'neutral' },
      { id: 'irest', name: 'Identifier & Sequence Number', bits: 32, row: 2, example: 'ID=0x1204 · Seq=1', rfc: 'RFC 792', description: 'Matches Echo Replies back to the originating ping process and sequence.', tone: 'green' },
    ],
  },
];

export interface ProtocolEntry {
  id: string;
  name: string;
  fullName: string;
  layer: string;
  transport: string;
  ports: string;
  rfc: string;
  summary: string;
  sequence: string;
  useCase: string;
}

export const PROTOCOL_CATALOG: ProtocolEntry[] = [
  { id: 'tcp', name: 'TCP', fullName: 'Transmission Control Protocol', layer: 'L4 Transport', transport: 'IP Proto 6', ports: 'N/A', rfc: 'RFC 9293', summary: 'Reliable, ordered, congestion-controlled byte stream using 3-way handshake and cumulative ACKs.', sequence: 'SYN → SYN-ACK → ACK → Data/ACK → FIN/ACK', useCase: 'HTTP/1.1, HTTP/2, SSH, TLS, PostgreSQL, SMTP' },
  { id: 'udp', name: 'UDP', fullName: 'User Datagram Protocol', layer: 'L4 Transport', transport: 'IP Proto 17', ports: 'N/A', rfc: 'RFC 768', summary: 'Lightweight 8-byte connectionless datagrams with zero handshake overhead or head-of-line blocking.', sequence: 'Datagram → (App handles reliability)', useCase: 'DNS, DHCP, QUIC/HTTP3, VoIP, WireGuard, SNMP' },
  { id: 'dns', name: 'DNS', fullName: 'Domain Name System', layer: 'L7 Application', transport: 'UDP / TCP', ports: '53 (DoT 853, DoH 443)', rfc: 'RFC 1035', summary: 'Hierarchical distributed database resolving hostnames to IPv4 (A), IPv6 (AAAA), MX, TXT, and CNAME records.', sequence: 'Stub → Recursive → Root → TLD → Authoritative', useCase: 'Every web, API, and email domain lookup' },
  { id: 'dhcp', name: 'DHCP', fullName: 'Dynamic Host Configuration Protocol', layer: 'L7 Application', transport: 'UDP', ports: '67 (Srv) / 68 (Cli)', rfc: 'RFC 2131', summary: 'Automatically leases IPv4 address, subnet mask, default gateway, and DNS server to joining hosts.', sequence: 'Discover (Bcast) → Offer → Request → Ack (DORA)', useCase: 'Zero-touch client onboarding on LAN & Wi-Fi' },
  { id: 'arp', name: 'ARP', fullName: 'Address Resolution Protocol', layer: 'L2.5 Link/Net', transport: 'EtherType 0x0806', ports: 'N/A', rfc: 'RFC 826', summary: 'Maps an on-link IPv4 address to its 48-bit Ethernet MAC address via local broadcast.', sequence: 'Broadcast Who-has IP? → Unicast Is-at MAC', useCase: 'Building Ethernet headers before sending frames' },
  { id: 'http', name: 'HTTP / HTTPS', fullName: 'Hypertext Transfer Protocol (over TLS)', layer: 'L7 Application', transport: 'TCP (H1/H2) / QUIC (H3)', ports: '80 / 443', rfc: 'RFC 9110–9114', summary: 'Stateless request-response protocol powering web pages, REST APIs, and CDN edge delivery.', sequence: 'TCP + TLS 1.3 → GET /resource → 200 OK', useCase: 'Browsers, microservices, GraphQL, webhooks' },
  { id: 'tls', name: 'TLS 1.3', fullName: 'Transport Layer Security 1.3', layer: 'L6/L7 Security', transport: 'TCP / QUIC', ports: '443 (wrapped)', rfc: 'RFC 8446', summary: 'Provides confidentiality (AEAD), integrity, and server authentication via X.509 certificates in 1-RTT.', sequence: 'ClientHello (KeyShare) → ServerHello + Cert + Finished → Finished', useCase: 'HTTPS, DoT, SMTPS, Zero-Trust mTLS' },
  { id: 'ssh', name: 'SSH', fullName: 'Secure Shell v2', layer: 'L7 Application', transport: 'TCP', ports: '22', rfc: 'RFC 4251', summary: 'Encrypted remote terminal access, port forwarding, and SFTP file transfer replacing plaintext Telnet.', sequence: 'Version → Diffie-Hellman KEX → PubKey Auth → Channel', useCase: 'Linux server administration, router CLI, Git' },
  { id: 'icmp', name: 'ICMP', fullName: 'Internet Control Message Protocol', layer: 'L3 Control', transport: 'IP Proto 1 / 58', ports: 'N/A', rfc: 'RFC 792 / 4443', summary: 'Diagnostic and error signaling protocol for ping, traceroute, Path MTU Discovery, and IPv6 NDP.', sequence: 'Echo Request (Type 8) → Echo Reply (Type 0)', useCase: 'Connectivity testing, MTU discovery, IPv6 SLAAC' },
  { id: 'ospf', name: 'OSPF', fullName: 'Open Shortest Path First', layer: 'L3 Routing', transport: 'IP Proto 89', ports: 'Multicast 224.0.0.5/6', rfc: 'RFC 2328', summary: 'Link-state interior gateway protocol using Dijkstra SPF algorithm over synchronized LSDB areas.', sequence: 'Hello → ExStart → Exchange (DBD) → Loading (LSA) → Full', useCase: 'Enterprise campus & data-center internal routing' },
  { id: 'bgp', name: 'BGP-4', fullName: 'Border Gateway Protocol', layer: 'L7/L3 Routing', transport: 'TCP', ports: '179', rfc: 'RFC 4271', summary: 'Path-vector exterior gateway protocol connecting Autonomous Systems across the global Internet.', sequence: 'TCP 179 → OPEN → KEEPALIVE → UPDATE (AS_PATH)', useCase: 'ISP peering, cloud Direct Connect, anycast CDNs' },
  { id: 'vlan', name: 'IEEE 802.1Q', fullName: 'VLAN Tagging', layer: 'L2 Data Link', transport: 'EtherType 0x8100', ports: 'N/A', rfc: 'IEEE 802.1Q', summary: 'Inserts a 4-byte tag carrying a 12-bit VLAN ID to multiplex isolated broadcast domains across trunk cables.', sequence: 'Access Port (untagged) → Switch Trunk (802.1Q tag) → Egress', useCase: 'Segmenting Corp, Voice, Guest, and DMZ traffic' },
  { id: 'stp', name: 'RSTP', fullName: 'Rapid Spanning Tree Protocol', layer: 'L2 Control', transport: 'Ethernet BPDU', ports: '01:80:C2:00:00:00', rfc: 'IEEE 802.1w', summary: 'Prevents catastrophic Layer 2 broadcast storms by electing a Root Bridge and blocking redundant loops.', sequence: 'Elect Root Bridge → Root Ports → Designated Ports → Block Loops', useCase: 'Redundant campus switch uplinks' },
  { id: 'nat', name: 'NAT / PAT', fullName: 'Network & Port Address Translation', layer: 'L3/L4 Edge', transport: 'IP + TCP/UDP', ports: 'Dynamic', rfc: 'RFC 3022', summary: 'Maps RFC 1918 private LAN addresses onto a shared public IPv4 address using unique ephemeral port tuples.', sequence: '192.168.1.10:51200 → 203.0.113.5:40001 (State Table)', useCase: 'Home routers, AWS NAT Gateways, IPv4 conservation' },
  { id: 'ipsec', name: 'IPsec VPN', fullName: 'IP Security (IKEv2 + ESP)', layer: 'L3 Security', transport: 'UDP 500/4500, ESP 50', ports: '500 / 4500', rfc: 'RFC 4301 / 7296', summary: 'Encrypts and authenticates entire IP packets across untrusted networks for site-to-site tunnels.', sequence: 'IKE_SA_INIT → IKE_AUTH → Encrypted ESP Tunnel', useCase: 'Branch-to-HQ and on-prem-to-AWS VPC tunnels' },
  { id: 'vxlan', name: 'VXLAN', fullName: 'Virtual Extensible LAN', layer: 'L2-over-L3 Overlay', transport: 'UDP', ports: '4789', rfc: 'RFC 7348', summary: 'Encapsulates Layer 2 Ethernet frames inside UDP/IP packets with a 24-bit VNI (16M segments) over Spine-Leaf fabrics.', sequence: 'Inner L2 Frame → VXLAN VNI → Outer UDP:4789/IP', useCase: 'Modern cloud data centers & EVPN multi-tenant fabrics' },
  { id: 'ntp', name: 'NTP', fullName: 'Network Time Protocol', layer: 'L7 Application', transport: 'UDP', ports: '123', rfc: 'RFC 5905', summary: 'Synchronizes system clocks across stratum hierarchies to millisecond accuracy for TLS certs & logs.', sequence: 'Client T1 → Server T2/T3 → Client T4 (Offset & Delay)', useCase: 'Log correlation, Kerberos, TLS validity checks' },
  { id: 'snmp', name: 'SNMPv3', fullName: 'Simple Network Management Protocol', layer: 'L7 Management', transport: 'UDP', ports: '161 / 162 (Traps)', rfc: 'RFC 3411', summary: 'Polls MIB counters (interface errors, CPU, throughput) and emits asynchronous traps with authPriv encryption.', sequence: 'Manager GET/WALK → Agent Response / Agent TRAP', useCase: 'NOC telemetry, switch port utilization monitoring' },
];

export interface TroubleshootingScenario {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  osiLayer: string;
  ticket: string;
  symptoms: string[];
  diagnosticOutputs: { command: string; output: string }[];
  question: string;
  options: { label: string; isCorrect: boolean; feedback: string }[];
  remediation: string;
}

export const TROUBLESHOOTING_SCENARIOS: TroubleshootingScenario[] = [
  {
    id: 'ts-gateway',
    title: 'Case 01: Local Ping Works, Internet Unreachable',
    difficulty: 'Beginner',
    osiLayer: 'Layer 3 — Network',
    ticket: 'A newly imaged workstation (192.168.10.25/24) can reach the office printer at 192.168.10.50, but every external website and 8.8.8.8 times out immediately.',
    symptoms: [
      'ping 192.168.10.50 succeeds in 0.7 ms',
      'ping 8.8.8.8 returns "Network is unreachable"',
      'Other PCs on the same switch have full internet access',
    ],
    diagnosticOutputs: [
      { command: 'ip addr', output: 'eth0: inet 192.168.10.25/24 brd 192.168.10.255 state UP' },
      { command: 'ip route', output: '192.168.10.0/24 dev eth0 proto kernel scope link src 192.168.10.25' },
      { command: 'arp -a', output: '192.168.10.50 ether 00:1b:44:11:3a:50 eth0' },
    ],
    question: 'What is the root cause revealed by the diagnostic output?',
    options: [
      { label: 'Missing default route (0.0.0.0/0 gateway) in the host routing table', isCorrect: true, feedback: 'Exact match! `ip route` only lists the directly connected 192.168.10.0/24 subnet. Without a default gateway (e.g., 192.168.10.1), the OS drops remote packets before even sending ARP.' },
      { label: 'DNS server 8.8.8.8 is down', isCorrect: false, feedback: 'We pinged 8.8.8.8 by raw IP address, bypassing DNS completely — yet the OS still reported Network is unreachable.' },
      { label: 'Physical Ethernet cable is unplugged', isCorrect: false, feedback: 'The link is UP and local LAN ping to 192.168.10.50 succeeds.' },
      { label: 'Switch port is in the wrong VLAN', isCorrect: false, feedback: 'If the switch port were isolated on another VLAN, the local ping to 192.168.10.50 would also fail.' },
    ],
    remediation: 'Configure the default gateway: `ip route add default via 192.168.10.1 dev eth0` (or verify DHCP Option 3 Router assignment).',
  },
  {
    id: 'ts-dns',
    title: 'Case 02: IP Connects Fine, Browser Fails by Name',
    difficulty: 'Beginner',
    osiLayer: 'Layer 7 — DNS',
    ticket: 'Users report every website shows ERR_NAME_NOT_RESOLVED in the browser, yet `ping 1.1.1.1` succeeds with 14 ms RTT.',
    symptoms: [
      'ping 1.1.1.1 → 0% packet loss, avg 14.2 ms',
      'curl https://app.netlab.local → Could not resolve host',
      'Local router gateway 10.0.0.1 responds to ping',
    ],
    diagnosticOutputs: [
      { command: 'cat /etc/resolv.conf', output: 'nameserver 10.0.0.250' },
      { command: 'dig @10.0.0.250 app.netlab.local', output: ';; connection timed out; no servers could be reached' },
      { command: 'dig @1.1.1.1 example.com', output: 'example.com. 300 IN A 93.184.216.34  (Query time: 12 msec)' },
    ],
    question: 'Which action isolates and fixes the fault?',
    options: [
      { label: 'Configured DNS resolver 10.0.0.250 is unreachable on UDP/53; point DHCP Option 6 to a healthy resolver', isCorrect: true, feedback: 'Spot on! L3 IP connectivity works (`ping 1.1.1.1` and `dig @1.1.1.1` both succeed), proving the fault is strictly the dead/firewalled DNS server 10.0.0.250.' },
      { label: 'Replace the core switch due to STP loop', isCorrect: false, feedback: 'An STP loop would disrupt L2/L3 connectivity everywhere, including 1.1.1.1.' },
      { label: 'Increase interface MTU to 9000 bytes', isCorrect: false, feedback: 'DNS queries are tiny (< 100 bytes) and unaffected by jumbo frame MTU.' },
      { label: 'Flush the ARP cache on the workstation', isCorrect: false, feedback: 'ARP to the gateway already works because external IPs are reachable.' },
    ],
    remediation: 'Restore the internal DNS service on 10.0.0.250 (verify UDP/TCP port 53 listener & firewall) or push redundant resolvers via DHCP Option 6.',
  },
  {
    id: 'ts-vlan',
    title: 'Case 03: Two Switches, Same VLAN, Zero Connectivity',
    difficulty: 'Intermediate',
    osiLayer: 'Layer 2 — 802.1Q Trunking',
    ticket: 'Finance laptops on Switch-A (VLAN 20) can reach each other, and Finance printers on Switch-B (VLAN 20) work locally — but laptops on Switch-A cannot reach printers on Switch-B.',
    symptoms: [
      'Uplink cable between Switch-A Gi0/24 and Switch-B Gi0/24 shows Link UP',
      'VLAN 10 traffic crosses the uplink cleanly',
      'ARP requests from VLAN 20 never arrive on Switch-B',
    ],
    diagnosticOutputs: [
      { command: 'show interfaces gi0/24 switchport (Switch-A)', output: 'Mode: trunk | Native VLAN: 1 | Allowed VLANs: 1,10' },
      { command: 'show interfaces gi0/24 switchport (Switch-B)', output: 'Mode: trunk | Native VLAN: 1 | Allowed VLANs: 1,10,20' },
    ],
    question: 'Why are VLAN 20 frames dropped between Switch-A and Switch-B?',
    options: [
      { label: 'Switch-A trunk port Gi0/24 does not include VLAN 20 in its allowed VLAN list', isCorrect: true, feedback: 'Correct! Switch-A filters out 802.1Q frames tagged with VLAN 20 at egress on Gi0/24 because only VLANs 1 and 10 are permitted.' },
      { label: 'IPv4 subnet masks do not match between Switch-A and Switch-B', isCorrect: false, feedback: 'Switches forward L2 Ethernet frames by MAC and VLAN tag, not IPv4 subnet masks.' },
      { label: 'Spanning Tree blocked VLAN 20 only while leaving VLAN 10 open', isCorrect: false, feedback: 'The switchport output directly shows VLAN 20 is missing from the trunk allowed list.' },
      { label: 'Switch-B needs NAT enabled', isCorrect: false, feedback: 'Hosts on the same VLAN communicate directly at Layer 2 without NAT.' },
    ],
    remediation: 'Add VLAN 20 to the trunk allowed list on Switch-A: `switchport trunk allowed vlan add 20`.',
  },
  {
    id: 'ts-mtu',
    title: 'Case 04: Ping Succeeds, Large HTTPS Responses Hang',
    difficulty: 'Advanced',
    osiLayer: 'Layer 3/4 — Path MTU & PMTUD',
    ticket: 'Over a newly provisioned IPsec VPN tunnel, SSH login prompts appear and tiny pings succeed, yet fetching large JSON API payloads or git pulls freeze mid-transfer.',
    symptoms: [
      'ping -s 64 10.50.0.10 succeeds with 0% loss',
      'ping -M do -s 1472 10.50.0.10 times out completely (100% loss)',
      'ping -M do -s 1360 10.50.0.10 succeeds cleanly',
    ],
    diagnosticOutputs: [
      { command: 'tcpdump -i tun0 icmp', output: '0 packets captured (Firewall dropping ICMP Type 3 Code 4 Fragmentation Needed)' },
      { command: 'ip link show tun0', output: 'tun0: mtu 1420 qdisc fq_codel state UP' },
    ],
    question: 'What classic networking failure is occurring?',
    options: [
      { label: 'Path MTU Discovery (PMTUD) black hole caused by IPsec overhead + blocked ICMP Type 3 Code 4', isCorrect: true, feedback: 'Nail on the head! Full 1500-byte TCP segments with DF=1 exceed the 1420-byte IPsec tunnel MTU, and because the firewall drops ICMP Fragmentation Needed messages, the sender never lowers its segment size.' },
      { label: 'TCP 3-way handshake SYN flood', isCorrect: false, feedback: 'Connections establish fine (SSH prompts appear); only full-sized data segments stall.' },
      { label: 'Duplicate MAC address on the LAN', isCorrect: false, feedback: 'A MAC conflict causes intermittent flapping regardless of packet byte size.' },
      { label: 'BGP route flapping', isCorrect: false, feedback: 'Small 64-byte and 1360-byte pings succeed continuously with 0% loss.' },
    ],
    remediation: 'Permit ICMP Type 3 Code 4 (Fragmentation Needed) on firewalls and enable TCP MSS clamping (`mss 1360`) on the VPN gateway interface.',
  },
  {
    id: 'ts-dup-ip',
    title: 'Case 05: Intermittent Drops & Flipping MAC in ARP Table',
    difficulty: 'Intermediate',
    osiLayer: 'Layer 2/3 — ARP Conflict',
    ticket: 'Connections to the staging database at 10.20.0.40 randomly reset every few seconds for all developers.',
    symptoms: [
      'SSH sessions to 10.20.0.40 drop with "Connection reset by peer"',
      'Switch logs report MACFLAP warnings on VLAN 20',
      'Two different MAC addresses answer ARP Who-has 10.20.0.40',
    ],
    diagnosticOutputs: [
      { command: 'arping -c 3 10.20.0.40', output: 'Reply from 10.20.0.40 [00:50:56:99:11:40] 0.4ms\nReply from 10.20.0.40 [dc:a6:32:7b:01:99] 0.6ms' },
      { command: 'show mac address-table vlan 20', output: 'Gi0/4 -> 00:50:56:99:11:40 | Gi0/17 -> dc:a6:32:7b:01:99' },
    ],
    question: 'What is happening on VLAN 20?',
    options: [
      { label: 'Duplicate IPv4 address conflict — another device on Gi0/17 was statically assigned 10.20.0.40', isCorrect: true, feedback: 'Exactly right! Two distinct NICs are replying to ARP for 10.20.0.40, causing clients to alternate sending TCP packets to the wrong host (which replies with TCP RST).' },
      { label: 'Normal ECMP load balancing', isCorrect: false, feedback: 'ECMP operates at Layer 3 across routers, never with two hosts claiming the same IP on one L2 VLAN without VRRP/anycast.' },
      { label: 'DHCP lease exhaustion', isCorrect: false, feedback: 'Lease exhaustion prevents new hosts from getting an IP rather than causing dual ARP replies.' },
      { label: 'TLS certificate expiration', isCorrect: false, feedback: 'TLS operates at Layer 6/7 and does not produce dual MAC replies in `arping`.' },
    ],
    remediation: 'Locate the conflicting host on port Gi0/17, move it out of the static server reservation range (or enforce DHCP Snooping + Dynamic ARP Inspection).',
  },
];
