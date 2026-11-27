import { CurriculumModule } from './types';

export const ADVANCED_MODULES: CurriculumModule[] = [
  {
    id: 'm05-transport-app',
    number: '05',
    title: 'Transport & Apps',
    folderColor: '#d9577a',
    lessons: [
      {
        id: 'tcp-handshake-flow',
        moduleId: 'm05-transport-app',
        title: 'TCP Handshake, Flow & Congestion',
        subtitle: 'Inspect SYN → SYN-ACK → ACK sequence numbers, sliding windows, retransmission, and FIN teardown.',
        durationMin: 12,
        difficulty: 'Intermediate',
        prerequisites: ['MAC, IP, Ports & Sockets'],
        objectives: [
          'Trace TCP 3-way handshake flags, Sequence numbers, and Acknowledgment numbers',
          'Distinguish Flow Control (receiver window rwnd) from Congestion Control (cwnd)',
          'Walk through graceful 4-way FIN/ACK connection termination and TIME_WAIT',
        ],
        realWorldApplication:
          'Understanding TCP slow start, BBR/CUBIC congestion windows, and TIME_WAIT sockets is essential for tuning high-traffic APIs and diagnosing stalled connections.',
        references: ['RFC 9293 (TCP)', 'RFC 5681 (Congestion Control)'],
        steps: [
          {
            id: 'tcp1',
            shortTitle: '1. SYN',
            tag: 'PROTOCOL',
            heading: 'Client initiates with SYN and random Initial Sequence Number',
            paragraphs: [
              'TCP creates a reliable byte stream over unreliable IP packets. The client moves from `CLOSED` to `SYN_SENT` and transmits a `SYN` segment with a cryptographically random Initial Sequence Number (`Seq = 1000`) plus its Maximum Segment Size (`MSS = 1460`).',
            ],
            metrics: [
              { label: 'CLIENT STATE', value: 'SYN_SENT', tone: 'amber' },
              { label: 'SERVER STATE', value: 'LISTEN' },
              { label: 'FLAGS', value: 'SYN=1', tone: 'violet' },
              { label: 'SEQ / ACK', value: '1000 / 0' },
              { label: 'MSS', value: '1,460 B' },
            ],
            nodes: [
              { id: 'c', label: 'Client', sublabel: 'State: SYN_SENT', badge: 'Seq=1000', kind: 'laptop', x: 185, y: 220, highlight: 'amber' },
              { id: 's', label: 'Server (:443)', sublabel: 'State: LISTEN', kind: 'server', x: 605, y: 220 },
            ],
            links: [{ from: 'c', to: 's', label: 'TCP/443', color: 'violet' }],
            flows: [{ from: 'c', to: 's', label: 'SYN (Seq=1000)', kind: 'handshake', delaySec: 0 }],
            inspectPacket: [
              { layer: 'L4 TCP', name: 'Flags', value: 'SYN=1, ACK=0', notes: 'Synchronize sequence number.' },
              { layer: 'L4 TCP', name: 'Seq / Window', value: 'Seq=1000 · Win=65535', notes: 'Advertises initial receive buffer.' },
            ],
          },
          {
            id: 'tcp2',
            shortTitle: '2. SYN-ACK',
            tag: 'PROTOCOL',
            heading: 'Server acknowledges Seq+1 and proposes its own ISN',
            paragraphs: [
              'The server enters `SYN_RECEIVED`, picks its own random sequence number (`Seq = 5000`), and sets `Ack = 1001` (`client Seq + 1`, because SYN consumes 1 virtual sequence number).',
            ],
            whatChanged: [
              'Server state: LISTEN → SYN_RECEIVED',
              'Server sets ACK = 1001 and own ISN Seq = 5000',
            ],
            metrics: [
              { label: 'CLIENT STATE', value: 'SYN_SENT' },
              { label: 'SERVER STATE', value: 'SYN_RCVD', tone: 'violet' },
              { label: 'FLAGS', value: 'SYN=1, ACK=1', tone: 'violet' },
              { label: 'SEQ / ACK', value: '5000 / 1001' },
              { label: 'RTT SO FAR', value: '0.5 RTT' },
            ],
            nodes: [
              { id: 'c', label: 'Client', sublabel: 'Waiting SYN-ACK', kind: 'laptop', x: 185, y: 220 },
              { id: 's', label: 'Server (:443)', sublabel: 'State: SYN_RCVD', badge: 'Seq=5000 Ack=1001', kind: 'server', x: 605, y: 220, highlight: 'violet' },
            ],
            links: [{ from: 'c', to: 's', label: 'TCP/443', color: 'violet' }],
            flows: [{ from: 's', to: 'c', label: 'SYN-ACK (5000/1001)', kind: 'response', delaySec: 0 }],
          },
          {
            id: 'tcp3',
            shortTitle: '3. ACK (Estab)',
            tag: 'TECHNIQUE',
            heading: 'Client confirms Ack=5001 — full-duplex ESTABLISHED',
            paragraphs: [
              'The client replies with `ACK` (`Seq = 1001`, `Ack = 5001`). Both sides enter `ESTABLISHED` and can now stream bytes simultaneously.',
              '`Flow Control` prevents a fast sender from overwhelming a slow receiver via the advertised `Window Size (rwnd)`, while `Congestion Control` (`cwnd`: Slow Start → Congestion Avoidance) protects intermediate routers from overload.',
            ],
            keyIdea:
              'Effective in-flight bytes allowed = min(Receiver Window rwnd, Congestion Window cwnd).',
            metrics: [
              { label: 'CLIENT STATE', value: 'ESTABLISHED', tone: 'green' },
              { label: 'SERVER STATE', value: 'ESTABLISHED', tone: 'green' },
              { label: 'FLAGS', value: 'ACK=1' },
              { label: 'SEQ / ACK', value: '1001 / 5001' },
              { label: 'HANDSHAKE', value: '1.0 RTT Done', tone: 'green' },
            ],
            nodes: [
              { id: 'c', label: 'Client', sublabel: 'ESTABLISHED', badge: 'cwnd=10 MSS', kind: 'laptop', x: 185, y: 220, highlight: 'green' },
              { id: 's', label: 'Server (:443)', sublabel: 'ESTABLISHED', badge: 'rwnd=64 KB', kind: 'server', x: 605, y: 220, highlight: 'green' },
            ],
            links: [{ from: 'c', to: 's', label: 'Full-Duplex Stream', color: 'green' }],
            flows: [
              { from: 'c', to: 's', label: 'ACK (5001) + Data', kind: 'request', delaySec: 0 },
              { from: 's', to: 'c', label: 'Cumulative ACK', kind: 'response', delaySec: 0.9 },
            ],
          },
          {
            id: 'tcp4',
            shortTitle: '4. FIN Close',
            tag: 'RECAP',
            heading: 'Four-way graceful teardown & TIME_WAIT protection',
            paragraphs: [
              'Because TCP is full-duplex, each direction closes independently: `FIN → ACK`, then `FIN → ACK` (4 segments).',
              'The side initiating active close holds the socket in `TIME_WAIT` (2× MSL, typically 60s) so stray delayed packets from the old connection cannot corrupt a brand-new connection reusing the same ports.',
            ],
            metrics: [
              { label: 'CLOSE STEPS', value: 'FIN/ACK × 2' },
              { label: 'ACTIVE CLOSER', value: 'TIME_WAIT', tone: 'amber' },
              { label: 'ABORT FLAG', value: 'RST (Reset)', tone: 'coral' },
              { label: 'RELIABILITY', value: 'Retx + SACK' },
              { label: 'STATUS', value: 'CLOSED' },
            ],
            nodes: [
              { id: 'c', label: 'Client', sublabel: 'FIN_WAIT → TIME_WAIT', kind: 'laptop', x: 185, y: 220, highlight: 'amber' },
              { id: 's', label: 'Server', sublabel: 'CLOSE_WAIT → CLOSED', kind: 'server', x: 605, y: 220 },
            ],
            links: [{ from: 'c', to: 's', dashed: true, label: '4-Way Teardown' }],
            flows: [
              { from: 'c', to: 's', label: 'FIN', kind: 'request', delaySec: 0 },
              { from: 's', to: 'c', label: 'ACK + FIN', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'tcp-q1',
            prompt: 'If a client sends SYN with Seq = 4200, what Acknowledgment number does the server send in its SYN-ACK?',
            options: ['4200', '4201', '0', '4199'],
            correctIndex: 1,
            explanation: 'The SYN flag consumes 1 logical sequence number, so the server replies with Ack = 4200 + 1 = 4201.',
          },
        ],
      },
      {
        id: 'udp-arp-icmp',
        moduleId: 'm05-transport-app',
        title: 'UDP, ARP & ICMP Essentials',
        subtitle: 'Low-overhead datagrams, IP-to-MAC address resolution, and diagnostic control messages.',
        durationMin: 9,
        difficulty: 'Beginner',
        prerequisites: ['Ethernet & Switch MAC Learning'],
        objectives: [
          'Explain why DNS, QUIC/HTTP3, and VoIP choose 8-byte UDP over TCP',
          'Animate ARP Who-has broadcast → Is-at unicast caching',
          'Use ICMP Echo (ping) and TTL Exceeded (traceroute) for diagnostics',
        ],
        realWorldApplication:
          'Every time a host starts talking to a new IP on its LAN, ARP fires first; without an ARP reply, not a single TCP or UDP packet can be framed.',
        references: ['RFC 768 (UDP)', 'RFC 826 (ARP)', 'RFC 792 (ICMP)'],
        steps: [
          {
            id: 'uai1',
            shortTitle: 'ARP Resolution',
            tag: 'PROTOCOL',
            heading: 'ARP bridges Layer 3 IP to Layer 2 MAC on the local link',
            paragraphs: [
              'Host A (`192.168.1.10`) wants to send a packet to `192.168.1.50` but does not know its MAC address. Host A broadcasts an `ARP Request` (`FF:FF:FF:FF:FF:FF`): "Who has 192.168.1.50? Tell 192.168.1.10."',
              'Every LAN host inspects the ARP request; only `192.168.1.50` sends a unicast `ARP Reply` with its MAC (`DE:AD:BE:EF:00:50`). Both hosts cache the mapping to avoid repeated broadcasts.',
            ],
            keyIdea:
              'IPv6 replaces ARP with ICMPv6 Neighbor Discovery (NDP) using solicited-node multicast instead of noisy LAN-wide broadcasts.',
            metrics: [
              { label: 'ETHERTYPE', value: '0x0806 (ARP)' },
              { label: 'REQUEST', value: 'Broadcast FF:FF', tone: 'amber' },
              { label: 'REPLY', value: 'Unicast MAC', tone: 'green' },
              { label: 'UDP HEADER', value: '8 Bytes Fixed' },
              { label: 'ICMP PING', value: 'Type 8 → Type 0' },
            ],
            nodes: [
              { id: 'a', label: 'Host A', sublabel: '192.168.1.10', kind: 'laptop', x: 145, y: 215, highlight: 'green' },
              { id: 'sw', label: 'LAN Switch', sublabel: 'Floods Broadcast', kind: 'switch', x: 390, y: 215 },
              { id: 'b', label: 'Host B', sublabel: '192.168.1.50', badge: 'Is-at DE:AD:50', kind: 'server', x: 645, y: 135, highlight: 'violet' },
              { id: 'c', label: 'Host C', sublabel: '192.168.1.60 (Ignores)', kind: 'laptop', x: 645, y: 300, dimmed: true },
            ],
            links: [
              { from: 'a', to: 'sw' },
              { from: 'sw', to: 'b', color: 'violet' },
              { from: 'sw', to: 'c', dashed: true },
            ],
            flows: [
              { from: 'a', to: 'b', label: 'Who-has .50?', kind: 'broadcast', delaySec: 0 },
              { from: 'b', to: 'a', label: 'Is-at DE:AD:50', kind: 'response', delaySec: 1.0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'uai-q1',
            prompt: 'How is an IPv4 ARP Request sent across an Ethernet LAN, and how is the ARP Reply returned?',
            options: [
              'Both are unicast',
              'Request is Layer 2 broadcast; Reply is Layer 2 unicast',
              'Both are multicast',
              'Request uses TCP port 53; Reply uses UDP',
            ],
            correctIndex: 1,
            explanation: 'Because the requester does not yet know the target’s MAC, ARP Request is broadcast (FF:FF:FF:FF:FF:FF), while the owner replies directly via unicast.',
          },
        ],
      },
      {
        id: 'dns-dhcp-http-tls',
        moduleId: 'm05-transport-app',
        title: 'DNS, DHCP DORA & TLS 1.3',
        subtitle: 'Animate DHCP automatic IP leasing, recursive DNS hierarchy, and 1-RTT HTTPS encryption.',
        durationMin: 11,
        difficulty: 'Intermediate',
        prerequisites: ['TCP Handshake, Flow & Congestion'],
        objectives: [
          'Trace DHCP DORA (Discover, Offer, Request, Acknowledge) on UDP 67/68',
          'Walk recursive vs authoritative DNS resolution and common record types (A, AAAA, CNAME, MX, TXT)',
          'Inspect TLS 1.3 1-RTT handshake key exchange and X.509 certificate verification',
        ],
        realWorldApplication:
          'When you join coffee-shop Wi-Fi, DHCP DORA leases your IP/gateway/DNS in ~40 ms, DNS resolves every host you visit, and TLS 1.3 protects your credentials over untrusted radio waves.',
        references: ['RFC 2131 (DHCP)', 'RFC 1035 (DNS)', 'RFC 8446 (TLS 1.3)'],
        steps: [
          {
            id: 'ddt1',
            shortTitle: 'DHCP DORA',
            tag: 'PROTOCOL',
            heading: 'Zero-touch IP onboarding: Discover → Offer → Request → Ack',
            paragraphs: [
              'A newly booted client has IP `0.0.0.0`. It broadcasts a `DHCP Discover` (`UDP 68 → 67`). The DHCP server proposes an IP, mask, gateway, DNS, and lease timer via `DHCP Offer`.',
              'The client broadcasts `DHCP Request` to accept the offer, and the server seals the lease with `DHCP Acknowledge` (`D-O-R-A`).',
            ],
            metrics: [
              { label: 'PORTS', value: 'UDP 68 ↔ 67' },
              { label: 'STEP 1', value: 'Discover (Bcast)', tone: 'amber' },
              { label: 'STEP 2', value: 'Offer (IP Lease)' },
              { label: 'STEP 3', value: 'Request' },
              { label: 'STEP 4', value: 'ACK (Bound!)', tone: 'green' },
            ],
            nodes: [
              { id: 'cli', label: 'New Laptop', sublabel: '0.0.0.0 → 192.168.1.42', kind: 'laptop', x: 185, y: 220, highlight: 'green' },
              { id: 'srv', label: 'DHCP Server', sublabel: 'Pool .10–.200', badge: 'DORA Lease', kind: 'server', x: 605, y: 220, highlight: 'violet' },
            ],
            links: [{ from: 'cli', to: 'srv', label: 'UDP 67/68', color: 'violet' }],
            flows: [
              { from: 'cli', to: 'srv', label: '1. Discover / 3. Request', kind: 'broadcast', delaySec: 0 },
              { from: 'srv', to: 'cli', label: '2. Offer / 4. ACK', kind: 'response', delaySec: 1.0 },
            ],
          },
          {
            id: 'ddt2',
            shortTitle: 'DNS Hierarchy',
            tag: 'PROTOCOL',
            heading: 'Recursive resolver walks Root → TLD → Authoritative',
            paragraphs: [
              'If a Recursive Resolver (`1.1.1.1`) has a cache miss for `api.netlab.academy`, it asks a `Root Server` (`.`), which refers it to the `.academy` `TLD Server`, which points to the domain’s `Authoritative Nameserver`.',
              'Record types power more than web IPs: `A` (IPv4), `AAAA` (IPv6), `CNAME` (alias), `MX` (mail servers), and `TXT` (SPF/DKIM email verification).',
            ],
            metrics: [
              { label: 'PORT', value: 'UDP/TCP 53' },
              { label: 'ROOT', value: '13 Logical Clusters' },
              { label: 'RECORDS', value: 'A / AAAA / MX / TXT' },
              { label: 'SECURE DNS', value: 'DoH / DoT / DNSSEC', tone: 'green' },
              { label: 'CACHE', value: 'TTL Controlled' },
            ],
            nodes: [
              { id: 'u', label: 'Stub Client', sublabel: 'Asks Recursive', kind: 'laptop', x: 115, y: 230 },
              { id: 'rec', label: 'Recursive DNS', sublabel: '1.1.1.1', kind: 'dns', x: 340, y: 230, highlight: 'violet' },
              { id: 'root', label: 'Root (.)', sublabel: '→ .academy', kind: 'server', x: 620, y: 105 },
              { id: 'tld', label: 'TLD (.academy)', sublabel: '→ NS1', kind: 'server', x: 620, y: 215 },
              { id: 'auth', label: 'Authoritative', sublabel: 'A 93.184.216.34', kind: 'server', x: 620, y: 325, highlight: 'green' },
            ],
            links: [
              { from: 'u', to: 'rec' },
              { from: 'rec', to: 'root' },
              { from: 'rec', to: 'tld' },
              { from: 'rec', to: 'auth', color: 'green' },
            ],
            flows: [
              { from: 'u', to: 'rec', label: 'api.netlab.academy?', kind: 'request', delaySec: 0 },
              { from: 'rec', to: 'auth', label: 'Iterative Lookup', kind: 'handshake', delaySec: 0.8 },
              { from: 'auth', to: 'rec', label: 'A Record', kind: 'response', delaySec: 1.5 },
            ],
          },
          {
            id: 'ddt3',
            shortTitle: 'TLS 1.3 (1-RTT)',
            tag: 'SECURITY',
            heading: 'HTTPS encryption + identity verification in a single round trip',
            paragraphs: [
              '`TLS 1.3 (RFC 8446)` cuts handshake latency in half compared to TLS 1.2: the client sends its ephemeral `ECDHE KeyShare` right inside `ClientHello`.',
              'The server immediately derives shared symmetric `AES-256-GCM` keys, signs its X.509 certificate chain, and encrypts everything from `ServerHello` onward — providing forward secrecy and tamper-proof integrity.',
            ],
            metrics: [
              { label: 'TLS 1.3 RTT', value: '1 RTT (Fast!)', tone: 'green' },
              { label: 'KEY EXCHANGE', value: 'X25519 ECDHE' },
              { label: 'CIPHER', value: 'AES-256-GCM' },
              { label: 'AUTH', value: 'X.509 Cert Chain' },
              { label: 'FORWARD SEC', value: 'Mandatory', tone: 'green' },
            ],
            nodes: [
              { id: 'cli', label: 'Browser', sublabel: 'Verifies CA Cert', kind: 'laptop', x: 185, y: 220, highlight: 'green' },
              { id: 'srv', label: 'HTTPS Server', sublabel: 'TLS 1.3 (:443)', badge: 'Encrypted AEAD', kind: 'server', x: 605, y: 220, highlight: 'violet' },
            ],
            links: [{ from: 'cli', to: 'srv', label: 'Encrypted Tunnel', color: 'green' }],
            flows: [
              { from: 'cli', to: 'srv', label: 'ClientHello + KeyShare', kind: 'handshake', delaySec: 0 },
              { from: 'srv', to: 'cli', label: 'ServerHello + {Cert, Fin}', kind: 'response', delaySec: 1.0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'ddt-q1',
            prompt: 'What is the exact four-message sequence of DHCP IPv4 lease acquisition?',
            options: [
              'SYN, SYN-ACK, ACK, FIN',
              'Discover, Offer, Request, Acknowledge',
              'Query, Referral, Answer, Cache',
              'Hello, ExStart, Exchange, Full',
            ],
            correctIndex: 1,
            explanation: 'DHCP uses DORA: Discover (client broadcast) → Offer (server) → Request (client) → Acknowledge (server).',
          },
        ],
      },
    ],
  },
  {
    id: 'm06-services',
    number: '06',
    title: 'Services & Infra',
    folderColor: '#e3ae3c',
    lessons: [
      {
        id: 'nat-pat-proxies',
        moduleId: 'm06-services',
        title: 'NAT, PAT & Load Balancing',
        subtitle: 'Share one public IP across thousands of devices and scale backends with reverse proxies.',
        durationMin: 10,
        difficulty: 'Intermediate',
        prerequisites: ['IPv4, Binary & CIDR Notation'],
        objectives: [
          'Trace Port Address Translation (PAT / NAT Overload) rewriting IP:Port tuples',
          'Distinguish Forward Proxies (protecting clients) from Reverse Proxies & Load Balancers (scaling servers)',
          'Compare L4 TCP load balancing with L7 HTTP path-aware routing',
        ],
        realWorldApplication:
          'Every home router and AWS NAT Gateway uses PAT so hundreds of private RFC 1918 devices share a single public IPv4 address.',
        references: ['RFC 3022 (Traditional NAT)'],
        steps: [
          {
            id: 'nat1',
            shortTitle: 'PAT Translation',
            tag: 'PROTOCOL',
            heading: 'One public IP serves an entire LAN using unique translated ports',
            paragraphs: [
              'Laptop A (`192.168.1.10:50001`) and Laptop B (`192.168.1.11:50001`) happen to pick the exact same source port! The NAT router rewrites them to `203.0.113.5:40001` and `203.0.113.5:40002` and saves both rows in its `NAT Translation Table`.',
              'When replies arrive on port `40002`, the router looks up the table and delivers the packet cleanly back to `192.168.1.11:50001`.',
            ],
            keyIdea:
              'PAT (NAT Overload) multiplexes ~64,000 concurrent sessions per public IPv4 address by rewriting both Source IP and Source Port.',
            metrics: [
              { label: 'PRIVATE A', value: '192.168.1.10:50001' },
              { label: 'PUBLIC A', value: '203.0.113.5:40001', tone: 'green' },
              { label: 'PRIVATE B', value: '192.168.1.11:50001' },
              { label: 'PUBLIC B', value: '203.0.113.5:40002', tone: 'violet' },
              { label: 'TYPE', value: 'PAT (Many-to-1)' },
            ],
            nodes: [
              { id: 'a', label: 'Laptop A', sublabel: '.1.10:50001', kind: 'laptop', x: 130, y: 140, highlight: 'green' },
              { id: 'b', label: 'Laptop B', sublabel: '.1.11:50001', kind: 'laptop', x: 130, y: 300, highlight: 'violet' },
              { id: 'nat', label: 'NAT/PAT Router', sublabel: '203.0.113.5', badge: 'State Table', kind: 'router', x: 400, y: 220, highlight: 'amber' },
              { id: 'web', label: 'Internet Server', sublabel: '93.184.216.34:443', kind: 'cloud', x: 660, y: 220 },
            ],
            links: [
              { from: 'a', to: 'nat', color: 'green' },
              { from: 'b', to: 'nat', color: 'violet' },
              { from: 'nat', to: 'web', label: 'Src 203.0.113.5', color: 'amber' },
            ],
            flows: [
              { from: 'a', to: 'nat', label: '.10:50001', kind: 'request', delaySec: 0 },
              { from: 'nat', to: 'web', label: '203.0.113.5:40001', kind: 'handshake', delaySec: 0.9 },
            ],
          },
          {
            id: 'nat2',
            shortTitle: 'Reverse Proxy LB',
            tag: 'TECHNIQUE',
            heading: 'Reverse proxies terminate TLS and distribute load across pools',
            paragraphs: [
              'A `Reverse Proxy / Load Balancer` sits in front of backend servers, terminates HTTPS TLS, runs health checks, and routes requests across healthy replicas using Round Robin, Least Connections, or L7 URL paths (`/api` vs `/static`).',
            ],
            metrics: [
              { label: 'L4 LB', value: 'TCP/UDP Fast' },
              { label: 'L7 LB', value: 'HTTP Path/Header', tone: 'green' },
              { label: 'HEALTH CHECK', value: 'Active /healthz' },
              { label: 'TLS OFFLOAD', value: 'At Edge Proxy' },
              { label: 'RESILIENCE', value: 'Auto Failover', tone: 'green' },
            ],
            nodes: [
              { id: 'u', label: 'Clients', sublabel: 'HTTPS 443', kind: 'laptop', x: 135, y: 220 },
              { id: 'lb', label: 'L7 Load Balancer', sublabel: 'NGINX / Envoy', kind: 'firewall', x: 390, y: 220, highlight: 'green' },
              { id: 's1', label: 'App Node 1', sublabel: 'Healthy (200)', kind: 'server', x: 655, y: 120, highlight: 'green' },
              { id: 's2', label: 'App Node 2', sublabel: 'Healthy (200)', kind: 'server', x: 655, y: 220, highlight: 'green' },
              { id: 's3', label: 'App Node 3', sublabel: 'Unhealthy (Skip)', kind: 'server', x: 655, y: 325, dimmed: true },
            ],
            links: [
              { from: 'u', to: 'lb' },
              { from: 'lb', to: 's1', color: 'green' },
              { from: 'lb', to: 's2', color: 'green' },
              { from: 'lb', to: 's3', dashed: true, color: 'coral' },
            ],
            flows: [
              { from: 'u', to: 'lb', label: 'GET /api', kind: 'request', delaySec: 0 },
              { from: 'lb', to: 's1', label: '50% Load', kind: 'response', delaySec: 0.8 },
            ],
          },
        ],
        quiz: [
          {
            id: 'nat-q1',
            prompt: 'How does PAT (NAT Overload) distinguish return traffic destined for two different LAN hosts sharing one public IP?',
            options: [
              'By mapping each internal session to a unique public source port number',
              'By embedding the host MAC address into the IPv4 header',
              'By using broadcast frames over the Internet',
              'By requiring IPv6 on the WAN',
            ],
            correctIndex: 0,
            explanation: 'PAT assigns unique translated external port numbers per session in its state table so return packets map cleanly back to the originating internal IP:Port.',
          },
        ],
      },
      {
        id: 'firewalls-vpn-ipsec',
        moduleId: 'm06-services',
        title: 'Firewalls, IPsec & VPN Tunneling',
        subtitle: 'Stateful packet inspection and encrypted site-to-site IPsec tunnels over the public Internet.',
        durationMin: 10,
        difficulty: 'Intermediate',
        prerequisites: ['NAT, PAT & Load Balancing'],
        objectives: [
          'Compare Stateless ACL filters with Stateful Inspection Firewalls',
          'Distinguish Site-to-Site VPNs from Remote-Access client VPNs',
          'Trace IPsec IKEv2 key negotiation and ESP Tunnel Mode encapsulation',
        ],
        realWorldApplication:
          'Branch offices connect securely to HQ and cloud VPCs over commodity broadband using IPsec ESP tunnels rather than costly private leased fiber.',
        references: ['RFC 4301 (IPsec)', 'RFC 7296 (IKEv2)'],
        steps: [
          {
            id: 'fv1',
            shortTitle: 'Stateful FW',
            tag: 'SECURITY',
            heading: 'Stateful firewalls track connection sessions automatically',
            paragraphs: [
              'A `Stateless ACL` checks every packet blindly in both directions — forcing you to open ephemeral ports `49152–65535` inbound for replies.',
              'A `Stateful Firewall` records outbound connections in a session table (`Src/Dst IP, Ports, TCP State`) and automatically permits matching return traffic while dropping unsolicited inbound probes.',
            ],
            metrics: [
              { label: 'MODE', value: 'Stateful Inspect', tone: 'green' },
              { label: 'OUTBOUND 443', value: 'Permit + Track' },
              { label: 'RETURN REPLY', value: 'Auto-Allowed', tone: 'green' },
              { label: 'UNSOLICITED IN', value: 'Default Deny', tone: 'coral' },
              { label: 'DEFAULT POLICY', value: 'Implicit Deny' },
            ],
            nodes: [
              { id: 'lan', label: 'Internal Host', sublabel: 'Trusted Zone', kind: 'laptop', x: 145, y: 220, highlight: 'green' },
              { id: 'fw', label: 'Stateful Firewall', sublabel: 'Session Table', badge: 'Allow Return', kind: 'firewall', x: 400, y: 220, highlight: 'amber' },
              { id: 'wan', label: 'External Host', sublabel: 'Untrusted WAN', kind: 'cloud', x: 655, y: 220 },
            ],
            links: [
              { from: 'lan', to: 'fw', color: 'green' },
              { from: 'fw', to: 'wan' },
            ],
            flows: [
              { from: 'lan', to: 'wan', label: 'TCP/443 Out', kind: 'request', delaySec: 0 },
              { from: 'wan', to: 'lan', label: 'Matched Reply', kind: 'response', delaySec: 1.0 },
            ],
          },
          {
            id: 'fv2',
            shortTitle: 'IPsec Tunnel',
            tag: 'PROTOCOL',
            heading: 'IPsec ESP wraps and encrypts entire private IP packets',
            paragraphs: [
              'First, two VPN gateways run `IKEv2` (`UDP 500/4500`) to authenticate each other and establish Security Associations (`SA`).',
              'Then `ESP Tunnel Mode` encrypts the entire original private packet (`10.1.0.5 → 10.2.0.9`) and slaps a new outer public IP header on it so ISP routers forward it blindly without ever seeing the private contents.',
            ],
            metrics: [
              { label: 'CONTROL', value: 'IKEv2 UDP 500' },
              { label: 'DATA PLANE', value: 'ESP (IP Proto 50)', tone: 'violet' },
              { label: 'INNER PACKET', value: 'AES-GCM Encrypted', tone: 'green' },
              { label: 'MTU IMPACT', value: '~1420 Bytes' },
              { label: 'MODERN ALT', value: 'WireGuard (UDP)' },
            ],
            nodes: [
              { id: 'b1', label: 'HQ LAN', sublabel: '10.1.0.0/24', kind: 'switch', x: 115, y: 220 },
              { id: 'g1', label: 'HQ VPN GW', sublabel: 'Encrypts ESP', kind: 'firewall', x: 300, y: 220, highlight: 'violet' },
              { id: 'g2', label: 'Branch VPN GW', sublabel: 'Decrypts ESP', kind: 'firewall', x: 525, y: 220, highlight: 'violet' },
              { id: 'b2', label: 'Branch LAN', sublabel: '10.2.0.0/24', kind: 'switch', x: 700, y: 220 },
            ],
            links: [
              { from: 'b1', to: 'g1' },
              { from: 'g1', to: 'g2', label: 'Encrypted ESP Tunnel', color: 'violet' },
              { from: 'g2', to: 'b2' },
            ],
            flows: [
              { from: 'g1', to: 'g2', label: 'OuterIP[ESP{InnerIP}]', kind: 'handshake', delaySec: 0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'fv-q1',
            prompt: 'Which IPsec protocol encrypts the payload and protects packet integrity inside a site-to-site VPN tunnel?',
            options: ['ARP', 'ESP (Encapsulating Security Payload)', 'SNMP', 'DHCP'],
            correctIndex: 1,
            explanation: 'ESP (IP Protocol 50) provides confidentiality (encryption), integrity, and authentication for tunneled IPsec traffic.',
          },
        ],
      },
      {
        id: 'wireless-wifi-wpa3',
        moduleId: 'm06-services',
        title: 'Wi-Fi Standards & WPA3 Security',
        subtitle: 'Radio channels, CSMA/CA collision avoidance, Wi-Fi 6/7, and WPA3-SAE authentication.',
        durationMin: 8,
        difficulty: 'Beginner',
        prerequisites: ['Ethernet & Switch MAC Learning'],
        objectives: [
          'Compare 2.4 GHz, 5 GHz, and 6 GHz spectrum trade-offs (range vs non-overlapping channels)',
          'Explain why Wi-Fi uses CSMA/CA (Collision Avoidance) instead of CSMA/CD',
          'Upgrade security thinking from WPA2-PSK to WPA3-SAE (Dragonfly) forward secrecy',
        ],
        realWorldApplication:
          'Designing dense office or stadium Wi-Fi requires non-overlapping 5/6 GHz channels and WPA3-Enterprise (802.1X) to avoid co-channel interference and offline dictionary attacks.',
        references: ['IEEE 802.11ax / 802.11be', 'Wi-Fi Alliance WPA3 Spec'],
        steps: [
          {
            id: 'wf1',
            shortTitle: 'RF & WPA3',
            tag: 'PROTOCOL',
            heading: 'Shared airwaves, non-overlapping channels, and WPA3-SAE',
            paragraphs: [
              'Because radios cannot listen while transmitting, Wi-Fi uses `CSMA/CA` with randomized backoff timers and explicit frame ACKs. On crowded 2.4 GHz, only channels `1, 6, and 11` do not overlap; `5 GHz` and `6 GHz` (Wi-Fi 6E/7) unlock wide 80/160 MHz channels.',
              '`WPA3` replaces WPA2’s 4-way PSK handshake (vulnerable to offline cracking) with `SAE (Simultaneous Authentication of Equals)`, adding forward secrecy and brute-force resistance.',
            ],
            metrics: [
              { label: '2.4 GHZ CH', value: '1, 6, 11 Only' },
              { label: '5 / 6 GHZ', value: 'High Speed, Short Range' },
              { label: 'ACCESS', value: 'CSMA/CA + OFDMA' },
              { label: 'SECURITY', value: 'WPA3-SAE / 802.1X', tone: 'green' },
              { label: 'ISOLATION', value: 'Guest VLAN' },
            ],
            nodes: [
              { id: 'u1', label: 'Phone (Wi-Fi 6E)', sublabel: '6 GHz WPA3-SAE', kind: 'laptop', x: 165, y: 155, highlight: 'green' },
              { id: 'u2', label: 'IoT Sensor', sublabel: '2.4 GHz Ch 6', kind: 'laptop', x: 165, y: 295 },
              { id: 'ap', label: 'Access Point', sublabel: 'Dual SSID → VLANs', kind: 'wifi', x: 430, y: 220, highlight: 'violet' },
              { id: 'sw', label: 'PoE Switch', sublabel: 'Trunk Corp + Guest', kind: 'switch', x: 665, y: 220 },
            ],
            links: [
              { from: 'u1', to: 'ap', label: '6 GHz', color: 'green', dashed: true },
              { from: 'u2', to: 'ap', label: '2.4 GHz', dashed: true },
              { from: 'ap', to: 'sw', label: 'PoE+ 802.1Q', color: 'violet' },
            ],
            flows: [
              { from: 'u1', to: 'ap', label: 'SAE Handshake', kind: 'handshake', delaySec: 0 },
              { from: 'ap', to: 'sw', label: 'Tagged Corp', kind: 'request', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'wf-q1',
            prompt: 'Which three 2.4 GHz Wi-Fi channels are non-overlapping in North America and standard global deployments?',
            options: ['1, 2, and 3', '1, 6, and 11', '36, 40, and 44', '2, 5, and 9'],
            correctIndex: 1,
            explanation: 'Each 2.4 GHz channel is 20–22 MHz wide with centers 5 MHz apart, so channels 1, 6, and 11 are the standard non-overlapping triad.',
          },
        ],
      },
    ],
  },
  {
    id: 'm07-security',
    number: '07',
    title: 'Network Security',
    folderColor: '#c0392b',
    lessons: [
      {
        id: 'spoofing-mitm-defense',
        moduleId: 'm07-security',
        title: 'ARP/DNS Spoofing & MITM Defense',
        subtitle: 'Safe architectural walkthrough of how spoofing works — and the exact protocol defenses that stop it.',
        durationMin: 11,
        difficulty: 'Intermediate',
        prerequisites: ['UDP, ARP & ICMP Essentials'],
        objectives: [
          'Apply the CIA Triad (Confidentiality, Integrity, Availability) and Defense in Depth',
          'Visualize how stateless ARP poisoning enables Layer 2 Man-in-the-Middle sniffing',
          'Defend LANs with DHCP Snooping, Dynamic ARP Inspection (DAI), DNSSEC, and TLS',
        ],
        realWorldApplication:
          'Modern corporate switches drop forged ARP packets automatically via Dynamic ARP Inspection (DAI) cross-checked against the DHCP Snooping binding table.',
        references: ['RFC 4033 (DNSSEC)', 'NIST SP 800-207'],
        steps: [
          {
            id: 'sec1',
            shortTitle: 'ARP Poisoning',
            tag: 'SECURITY',
            heading: 'Why trust-by-default ARP allows MITM redirection',
            paragraphs: [
              'Classic ARP is completely stateless: if a rogue host on an unprotected LAN sends forged gratuitous ARP replies claiming "I am Gateway `192.168.1.1`," victim hosts overwrite their ARP cache and send traffic through the attacker first (`MITM`).',
              'Plaintext protocols (`HTTP`, `Telnet`) expose credentials immediately to packet sniffers, while `HTTPS/TLS` still protects confidentiality (though availability can be disrupted).',
            ],
            metrics: [
              { label: 'THREAT', value: 'ARP Spoofing', tone: 'coral' },
              { label: 'CIA IMPACT', value: 'Conf. + Integrity', tone: 'coral' },
              { label: 'SWITCH FIX', value: 'DAI + DHCP Snoop', tone: 'green' },
              { label: 'L7 FIX', value: 'Mandatory TLS', tone: 'green' },
              { label: 'DNS FIX', value: 'DNSSEC + DoH' },
            ],
            nodes: [
              { id: 'vic', label: 'Victim Host', sublabel: '192.168.1.10', kind: 'laptop', x: 145, y: 225 },
              { id: 'atk', label: 'Rogue Node', sublabel: 'Forged ARP Reply', badge: 'Blocked by DAI', kind: 'attacker', x: 400, y: 115, highlight: 'coral' },
              { id: 'sw', label: 'Hardened Switch', sublabel: 'DAI Enabled', kind: 'switch', x: 400, y: 285, highlight: 'green' },
              { id: 'gw', label: 'Real Gateway', sublabel: '192.168.1.1', kind: 'router', x: 655, y: 225, highlight: 'green' },
            ],
            links: [
              { from: 'vic', to: 'sw', color: 'green' },
              { from: 'sw', to: 'gw', color: 'green' },
              { from: 'atk', to: 'sw', label: 'DAI Drops Forged ARP!', color: 'coral', dashed: true },
            ],
            flows: [
              { from: 'atk', to: 'sw', label: 'Fake ARP (Dropped)', kind: 'alert', delaySec: 0 },
              { from: 'vic', to: 'gw', label: 'Verified Path', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'sec-q1',
            prompt: 'Which Layer 2 switch security feature validates ARP packets against a trusted DHCP Snooping binding table to block ARP spoofing?',
            options: ['Spanning Tree PortFast', 'Dynamic ARP Inspection (DAI)', 'NAT Overload', 'OSPF Authentication'],
            correctIndex: 1,
            explanation: 'Dynamic ARP Inspection (DAI) drops ARP packets whose IP-to-MAC mapping does not match the trusted DHCP Snooping database.',
          },
        ],
      },
      {
        id: 'syn-flood-ddos',
        moduleId: 'm07-security',
        title: 'SYN Floods, DDoS & VLAN Hopping',
        subtitle: 'Exhausting TCP state tables, volumetric floods, and cryptographic SYN cookie defenses.',
        durationMin: 10,
        difficulty: 'Intermediate',
        prerequisites: ['TCP Handshake, Flow & Congestion'],
        objectives: [
          'Explain how SYN floods exhaust server half-open connection queues',
          'Mitigate SYN floods statelessly using TCP SYN Cookies',
          'Prevent VLAN hopping by disabling DTP auto-trunking and avoiding Native VLAN 1',
        ],
        realWorldApplication:
          'Linux kernels enable `net.ipv4.tcp_syncookies = 1` by default, allowing web edges to absorb millions of spoofed SYN packets per second without running out of RAM.',
        references: ['RFC 4987 (TCP SYN Flooding & Defenses)'],
        steps: [
          {
            id: 'dd1',
            shortTitle: 'SYN Cookies',
            tag: 'SECURITY',
            heading: 'Defeating half-open SYN floods with zero server memory',
            paragraphs: [
              'In a `SYN Flood`, spoofed IPs send thousands of `SYN` packets and never send the final `ACK`, filling the server’s `SYN Backlog` queue so legitimate users cannot connect.',
              'With `SYN Cookies`, when the backlog fills up, the server allocates **zero memory** — instead, it encodes connection metadata cryptographically inside the `SYN-ACK` sequence number (`ISN`). Only a real client returning `ACK(ISN+1)` triggers socket allocation!',
            ],
            keyIdea:
              'Anycast scrubbing centers absorb volumetric UDP/amplification DDoS floods across global PoPs before traffic ever reaches origin servers.',
            metrics: [
              { label: 'ATTACK', value: 'SYN Flood (L4)', tone: 'coral' },
              { label: 'TARGET', value: 'SYN Backlog RAM' },
              { label: 'DEFENSE', value: 'TCP SYN Cookies', tone: 'green' },
              { label: 'STATE ALLOC', value: '0 Bytes on SYN', tone: 'green' },
              { label: 'VLAN DEFENSE', value: 'No Native VLAN 1' },
            ],
            nodes: [
              { id: 'bot', label: 'Spoofed Botnet', sublabel: '100k SYN/s', kind: 'attacker', x: 145, y: 135, highlight: 'coral' },
              { id: 'leg', label: 'Real User', sublabel: 'Completes ACK', kind: 'laptop', x: 145, y: 300, highlight: 'green' },
              { id: 'edge', label: 'DDoS Scrub / FW', sublabel: 'SYN Cookie Proxy', kind: 'firewall', x: 420, y: 215, highlight: 'violet' },
              { id: 'srv', label: 'Origin Server', sublabel: 'Healthy & Online', kind: 'server', x: 665, y: 215, highlight: 'green' },
            ],
            links: [
              { from: 'bot', to: 'edge', color: 'coral', dashed: true },
              { from: 'leg', to: 'edge', color: 'green' },
              { from: 'edge', to: 'srv', label: 'Verified Only', color: 'green' },
            ],
            flows: [
              { from: 'bot', to: 'edge', label: 'Spoofed SYN', kind: 'alert', delaySec: 0 },
              { from: 'leg', to: 'srv', label: 'Valid 3-Way', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'dd-q1',
            prompt: 'How do TCP SYN Cookies protect a server during a SYN flood?',
            options: [
              'By blocking all TCP port 443 traffic',
              'By encoding handshake state into the SYN-ACK sequence number so zero memory is allocated until the client returns a valid ACK',
              'By switching the server to UDP',
              'By increasing the Ethernet MTU',
            ],
            correctIndex: 1,
            explanation: 'SYN cookies avoid storing half-open state on SYN receipt, reconstructing the session only when a genuine client replies with Ack = cookie + 1.',
          },
        ],
      },
      {
        id: 'zero-trust-ids-ir',
        moduleId: 'm07-security',
        title: 'Zero Trust, IDS/IPS & Hardening',
        subtitle: 'Never trust, always verify — mTLS microsegmentation, inline IPS, NAC 802.1X, and SIEM logging.',
        durationMin: 9,
        difficulty: 'Advanced',
        prerequisites: ['Firewalls, IPsec & VPN Tunneling'],
        objectives: [
          'Replace castle-and-moat perimeter trust with Zero Trust identity-verified microsegmentation',
          'Distinguish passive IDS (alerting) from inline IPS (active blocking)',
          'Enforce port-level Network Access Control (802.1X) and structured incident response',
        ],
        realWorldApplication:
          'Google BeyondCorp and modern service meshes authenticate every user, device posture, and microservice call via mutual TLS (mTLS) regardless of network location.',
        references: ['NIST SP 800-207 (Zero Trust Architecture)'],
        steps: [
          {
            id: 'zt1',
            shortTitle: 'Zero Trust',
            tag: 'SECURITY',
            heading: 'Verify identity + device posture on every single request',
            paragraphs: [
              'Traditional perimeter firewalls assumed everything inside the office LAN was safe — letting a single compromised laptop pivot laterally across internal databases.',
              '`Zero Trust` enforces least-privilege access per request using strong identity + mutual TLS (`mTLS`), paired with inline `IPS` signature/anomaly prevention and centralized SIEM logging.',
            ],
            metrics: [
              { label: 'PRINCIPLE', value: 'Explicit Verify', tone: 'green' },
              { label: 'LATERAL MOVE', value: 'Microsegmented' },
              { label: 'IDS VS IPS', value: 'Alert vs Inline Drop' },
              { label: 'PORT NAC', value: 'IEEE 802.1X' },
              { label: 'TRANSPORT', value: 'mTLS Everywhere', tone: 'violet' },
            ],
            nodes: [
              { id: 'u', label: 'Device + User', sublabel: 'Checked Posture', kind: 'laptop', x: 140, y: 220, highlight: 'green' },
              { id: 'pep', label: 'Policy Engine', sublabel: 'Identity + IPS', badge: 'mTLS Verified', kind: 'firewall', x: 400, y: 220, highlight: 'violet' },
              { id: 'app', label: 'Billing API', sublabel: 'Scoped Access Only', kind: 'server', x: 660, y: 150, highlight: 'green' },
              { id: 'hr', label: 'HR DB', sublabel: 'Denied by Policy', kind: 'database', x: 660, y: 295, dimmed: true },
            ],
            links: [
              { from: 'u', to: 'pep', color: 'violet' },
              { from: 'pep', to: 'app', label: 'mTLS Allow', color: 'green' },
              { from: 'pep', to: 'hr', label: 'Deny', color: 'coral', dashed: true },
            ],
            flows: [
              { from: 'u', to: 'app', label: 'Scoped Token + mTLS', kind: 'handshake', delaySec: 0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'zt-q1',
            prompt: 'What is the key operational difference between an IDS and an IPS?',
            options: [
              'IDS encrypts packets; IPS compresses them',
              'IDS monitors traffic passively and raises alerts; IPS sits inline and actively drops malicious packets',
              'IDS only works on IPv6',
              'IPS replaces DNS servers',
            ],
            correctIndex: 1,
            explanation: 'An Intrusion Detection System (IDS) observes mirrored traffic and alerts analysts, whereas an Intrusion Prevention System (IPS) sits inline to drop attacks in real time.',
          },
        ],
      },
    ],
  },
  {
    id: 'm08-advanced',
    number: '08',
    title: 'Advanced Net',
    folderColor: '#5a43a6',
    lessons: [
      {
        id: 'mpls-qos-shaping',
        moduleId: 'm08-advanced',
        title: 'MPLS, QoS Shaping & Policing',
        subtitle: 'Label-switched carrier backbones and DSCP queuing so voice never starves behind backups.',
        durationMin: 10,
        difficulty: 'Advanced',
        prerequisites: ['BGP & Autonomous Systems'],
        objectives: [
          'Trace MPLS label push, swap, and pop across LER and LSR routers',
          'Mark real-time traffic with DSCP EF (46) for Priority Queuing',
          'Contrast Traffic Shaping (buffers bursts smoothly) with Traffic Policing (drops/remarks excess)',
        ],
        realWorldApplication:
          'Telecom providers and SD-WAN gateways mark voice calls as DSCP EF (46) so huge midnight database backups cannot induce audio jitter.',
        references: ['RFC 3031 (MPLS)', 'RFC 2474 (DiffServ QoS)'],
        steps: [
          {
            id: 'mq1',
            shortTitle: 'MPLS & QoS',
            tag: 'TECHNIQUE',
            heading: 'Label switching + Differentiated Services queuing',
            paragraphs: [
              '`MPLS` inserts a tiny 32-bit label shim between Layer 2 and Layer 3. Core routers (`LSR`) swap labels at line rate without consulting massive IP routing tables, enabling carrier VPNs and traffic engineering.',
              '`QoS` classifies flows using IP `DSCP` bits: `Traffic Shaping` delays excess bursts in a buffer to match an ISP CIR rate smoothly, while `Traffic Policing` immediately drops or remarks packets exceeding the limit.',
            ],
            metrics: [
              { label: 'MPLS SHIM', value: '32-bit (L2.5)' },
              { label: 'VOICE DSCP', value: 'EF (46) Priority', tone: 'green' },
              { label: 'SHAPING', value: 'Queues Excess' },
              { label: 'POLICING', value: 'Drops Excess', tone: 'coral' },
              { label: 'USE CASE', value: 'Carrier + VoIP' },
            ],
            nodes: [
              { id: 'ler1', label: 'Ingress LER', sublabel: 'Push Label 204', kind: 'router', x: 155, y: 220, highlight: 'violet' },
              { id: 'lsr', label: 'Core LSR', sublabel: 'Swap 204 → 319', kind: 'router', x: 400, y: 220, highlight: 'green' },
              { id: 'ler2', label: 'Egress LER', sublabel: 'Pop Label → IP', kind: 'router', x: 645, y: 220, highlight: 'blue' },
            ],
            links: [
              { from: 'ler1', to: 'lsr', label: 'Label 204', color: 'violet' },
              { from: 'lsr', to: 'ler2', label: 'Label 319', color: 'green' },
            ],
            flows: [
              { from: 'ler1', to: 'lsr', label: '[L:204] EF Voice', kind: 'handshake', delaySec: 0 },
              { from: 'lsr', to: 'ler2', label: '[L:319] Priority', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'mq-q1',
            prompt: 'How does QoS Traffic Shaping handle packets that exceed the configured rate limit compared to Traffic Policing?',
            options: [
              'Shaping buffers and delays excess packets to smooth traffic; Policing drops or remarks them immediately',
              'Shaping drops packets; Policing encrypts them',
              'Both silently discard all UDP traffic',
              'Policing only works at Layer 1',
            ],
            correctIndex: 0,
            explanation: 'Shaping queues excess traffic into a leaky/token bucket to smooth bursts (adds slight latency, avoids TCP drops), whereas policing drops or downgrades excess packets immediately.',
          },
        ],
      },
      {
        id: 'ha-spine-leaf-vxlan',
        moduleId: 'm08-advanced',
        title: 'VRRP, Spine-Leaf & VXLAN/EVPN',
        subtitle: 'Modern cloud data center fabrics: first-hop failover, non-blocking Clos topologies, and L2-over-L3 overlays.',
        durationMin: 11,
        difficulty: 'Advanced',
        prerequisites: ['VLANs & IEEE 802.1Q Trunking', 'Dynamic Routing: RIP, OSPF & ECMP'],
        objectives: [
          'Provide redundant default gateways via VRRP/HSRP virtual IPs',
          'Explain why Spine-Leaf replaces 3-tier STP topologies with predictable 2-hop ECMP latency',
          'Encapsulate Layer 2 segments across Layer 3 fabrics using VXLAN (UDP 4789) + BGP EVPN',
        ],
        realWorldApplication:
          'Every hyperscale cloud region runs a Spine-Leaf Clos fabric with VXLAN/Geneve overlays so virtual machines can live-migrate across racks without changing IP addresses.',
        references: ['RFC 7348 (VXLAN)', 'RFC 7432 (BGP EVPN)', 'RFC 5798 (VRRP)'],
        steps: [
          {
            id: 'vx1',
            shortTitle: 'Spine-Leaf VXLAN',
            tag: 'TECHNIQUE',
            heading: 'Predictable east-west fabrics with 16 million virtual segments',
            paragraphs: [
              'In a `Spine-Leaf` topology, every Leaf switch uplinks to every Spine switch over Layer 3 ECMP — zero STP blocking and identical hop count between any two racks.',
              '`VXLAN` wraps Layer 2 frames inside `UDP/4789` IP packets with a 24-bit `VNI` (16.7 million isolated tenant networks vs VLAN’s 4,094 limit), while `BGP EVPN` distributes MAC/IP locations cleanly in the control plane.',
            ],
            metrics: [
              { label: 'FABRIC', value: 'Spine-Leaf ECMP', tone: 'green' },
              { label: 'OVERLAY', value: 'VXLAN UDP 4789', tone: 'violet' },
              { label: 'VNI SCALE', value: '16.7 Million' },
              { label: 'CONTROL PLANE', value: 'BGP EVPN' },
              { label: 'FHRP', value: 'VRRP / Anycast GW' },
            ],
            nodes: [
              { id: 'sp1', label: 'Spine 1', sublabel: 'L3 ECMP Core', kind: 'router', x: 270, y: 110, highlight: 'violet' },
              { id: 'sp2', label: 'Spine 2', sublabel: 'L3 ECMP Core', kind: 'router', x: 530, y: 110, highlight: 'violet' },
              { id: 'lf1', label: 'Leaf 1 (VTEP)', sublabel: 'Encap VNI 10050', kind: 'switch', x: 185, y: 295, highlight: 'green' },
              { id: 'lf2', label: 'Leaf 2 (VTEP)', sublabel: 'Decap VNI 10050', kind: 'switch', x: 615, y: 295, highlight: 'green' },
            ],
            links: [
              { from: 'lf1', to: 'sp1', color: 'green' },
              { from: 'lf1', to: 'sp2', color: 'green' },
              { from: 'lf2', to: 'sp1', color: 'green' },
              { from: 'lf2', to: 'sp2', color: 'green' },
            ],
            flows: [
              { from: 'lf1', to: 'sp1', label: 'VXLAN VNI 10050', kind: 'handshake', delaySec: 0 },
              { from: 'sp1', to: 'lf2', label: 'UDP 4789 → VTEP', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'vx-q1',
            prompt: 'Why did cloud data centers adopt VXLAN (24-bit VNI) over traditional IEEE 802.1Q VLANs (12-bit VID)?',
            options: [
              'VXLAN removes the need for IP addresses',
              'VXLAN scales from 4,094 segments to 16.7 million segments and tunnels Layer 2 across Layer 3 ECMP fabrics',
              'VXLAN runs over TCP port 80',
              'VXLAN requires Spanning Tree',
            ],
            correctIndex: 1,
            explanation: 'VXLAN’s 24-bit VNI supports 16.7M isolated tenant segments and encapsulates L2 frames inside UDP/IP so they traverse routed Spine-Leaf fabrics.',
          },
        ],
      },
      {
        id: 'sdn-network-automation',
        moduleId: 'm08-advanced',
        title: 'SDN & Python/Ansible Automation',
        subtitle: 'Manage 500 routers as code with centralized controllers, Netmiko, NAPALM, and idempotent Ansible playbooks.',
        durationMin: 9,
        difficulty: 'Advanced',
        prerequisites: ['VRRP, Spine-Leaf & VXLAN/EVPN'],
        objectives: [
          'Separate the SDN Control Plane from the high-speed hardware Data Plane',
          'Automate multi-vendor device changes safely using Ansible, Python Netmiko, and NAPALM',
          'Validate intent with pre/post automated state diffs instead of manual CLI typing',
        ],
        realWorldApplication:
          'Manually typing CLI commands across 200 switches causes configuration drift and outages; NetOps teams store VLANs and BGP peers in Git and deploy via CI/CD.',
        references: ['RFC 6241 (NETCONF)', 'RFC 8040 (RESTCONF)'],
        steps: [
          {
            id: 'sdn1',
            shortTitle: 'NetDevOps Flow',
            tag: 'TECHNIQUE',
            heading: 'Source of truth → Ansible / Python → Multi-vendor fleet',
            paragraphs: [
              '`Software-Defined Networking (SDN)` decouples the brain (`Control Plane`) from the packet-forwarding ASICs (`Data Plane`), exposing programmable REST/gRPC/NETCONF APIs.',
              'With `Ansible` (declarative, idempotent YAML), `Python Netmiko` (SSH CLI automation), and `NAPALM` (vendor-neutral getters + atomic rollback commits), engineers push validated changes across hundreds of devices in seconds.',
            ],
            metrics: [
              { label: 'SOURCE OF TRUTH', value: 'Git / NetBox' },
              { label: 'PLAYBOOKS', value: 'Ansible YAML', tone: 'green' },
              { label: 'PYTHON LIBS', value: 'Netmiko / NAPALM' },
              { label: 'APIS', value: 'NETCONF / gNMI', tone: 'violet' },
              { label: 'SAFETY', value: 'Atomic Diff+Rollback' },
            ],
            nodes: [
              { id: 'git', label: 'Git + Ansible', sublabel: 'Intent-Based YAML', kind: 'laptop', x: 145, y: 220, highlight: 'green' },
              { id: 'ctrl', label: 'SDN Controller', sublabel: 'NAPALM / NETCONF', kind: 'server', x: 400, y: 220, highlight: 'violet' },
              { id: 'd1', label: 'Core R1', sublabel: 'Synced ✓', kind: 'router', x: 655, y: 125, highlight: 'green' },
              { id: 'd2', label: 'Leaf SW2', sublabel: 'Synced ✓', kind: 'switch', x: 655, y: 220, highlight: 'green' },
              { id: 'd3', label: 'Edge FW3', sublabel: 'Synced ✓', kind: 'firewall', x: 655, y: 315, highlight: 'green' },
            ],
            links: [
              { from: 'git', to: 'ctrl', color: 'green' },
              { from: 'ctrl', to: 'd1', color: 'violet' },
              { from: 'ctrl', to: 'd2', color: 'violet' },
              { from: 'ctrl', to: 'd3', color: 'violet' },
            ],
            flows: [
              { from: 'git', to: 'ctrl', label: 'CI/CD Merge', kind: 'request', delaySec: 0 },
              { from: 'ctrl', to: 'd1', label: 'Push Config', kind: 'handshake', delaySec: 0.7 },
              { from: 'ctrl', to: 'd2', label: 'Verify State', kind: 'response', delaySec: 1.1 },
            ],
          },
        ],
        quiz: [
          {
            id: 'sdn-q1',
            prompt: 'What is the defining architectural shift of Software-Defined Networking (SDN)?',
            options: [
              'Eliminating Ethernet cables',
              'Decoupling the programmable Control Plane from the packet-forwarding Data Plane',
              'Replacing IPv4 with MAC-only routing',
              'Running all routers over Wi-Fi',
            ],
            correctIndex: 1,
            explanation: 'SDN separates control intelligence into centralized/programmable controllers while keeping fast forwarding tables in the data plane.',
          },
        ],
      },
    ],
  },
  {
    id: 'm09-cloud',
    number: '09',
    title: 'Cloud Networking',
    folderColor: '#2a9d8f',
    lessons: [
      {
        id: 'cloud-vpc-architecture',
        moduleId: 'm09-cloud',
        title: 'Cloud VPC, Subnets, IGW & NAT',
        subtitle: 'Design production AWS/Azure/GCP virtual networks with public/private subnets, route tables, and security groups.',
        durationMin: 11,
        difficulty: 'Intermediate',
        prerequisites: ['NAT, PAT & Load Balancing'],
        objectives: [
          'Distinguish Public Subnets (route 0.0.0.0/0 → IGW) from Private Subnets (0.0.0.0/0 → NAT GW)',
          'Compare stateful Security Groups (instance-level) with stateless Network ACLs (subnet-level)',
          'Map equivalent concepts across AWS VPC, Azure VNet, and Google Cloud VPC',
        ],
        realWorldApplication:
          'Keeping databases inside Private Subnets with zero public IPv4 addresses while routing outbound OS patches through a NAT Gateway is the #1 cloud security baseline.',
        references: ['AWS VPC User Guide', 'Google Cloud VPC Docs'],
        steps: [
          {
            id: 'vpc1',
            shortTitle: 'Public vs Private',
            tag: 'TECHNIQUE',
            heading: 'A subnet’s Route Table decides whether it is Public or Private',
            paragraphs: [
              'Inside a `10.0.0.0/16` Cloud VPC, a **Public Subnet** (`10.0.1.0/24`) has a route `0.0.0.0/0 → Internet Gateway (IGW)` and hosts Load Balancers or NAT Gateways.',
              'A **Private Subnet** (`10.0.2.0/24`) hosts app servers and databases. Its route `0.0.0.0/0 → NAT Gateway` lets instances download patches outbound while making unsolicited inbound Internet connections impossible.',
            ],
            keyIdea:
              'Security Groups are STATEFUL (allow-only rules at the ENI); Network ACLs are STATELESS (allow + explicit deny rules at the subnet boundary).',
            metrics: [
              { label: 'VPC CIDR', value: '10.0.0.0/16' },
              { label: 'PUBLIC RT', value: '0.0.0.0/0 → IGW', tone: 'green' },
              { label: 'PRIVATE RT', value: '0.0.0.0/0 → NAT', tone: 'violet' },
              { label: 'SEC GROUP', value: 'Stateful (Allow)' },
              { label: 'NACL', value: 'Stateless (Subnet)' },
            ],
            nodes: [
              { id: 'inet', label: 'Internet', sublabel: 'Users', kind: 'cloud', x: 115, y: 215 },
              { id: 'igw', label: 'Internet GW', sublabel: 'VPC Edge', kind: 'router', x: 280, y: 215, highlight: 'amber' },
              { id: 'pub', label: 'Public Subnet', sublabel: 'ALB + NAT GW (10.0.1.0/24)', kind: 'firewall', x: 485, y: 140, highlight: 'green' },
              { id: 'priv', label: 'Private Subnet', sublabel: 'App + DB (10.0.2.0/24)', kind: 'database', x: 675, y: 270, highlight: 'violet' },
            ],
            links: [
              { from: 'inet', to: 'igw' },
              { from: 'igw', to: 'pub', label: 'HTTPS 443', color: 'green' },
              { from: 'pub', to: 'priv', label: 'SG Internal Only', color: 'violet' },
            ],
            flows: [
              { from: 'inet', to: 'pub', label: 'User → ALB', kind: 'request', delaySec: 0 },
              { from: 'pub', to: 'priv', label: 'Forwarded to App', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'vpc-q1',
            prompt: 'What technically makes a subnet a "Public Subnet" in AWS VPC?',
            options: [
              'Its name contains the word Public',
              'Its associated Route Table has a default route (0.0.0.0/0) pointing to an Internet Gateway (IGW)',
              'It uses a /24 CIDR mask',
              'It disables Security Groups',
            ],
            correctIndex: 1,
            explanation: 'A subnet is public strictly when its route table routes 0.0.0.0/0 directly to an Internet Gateway (and instances hold public IPs).',
          },
        ],
      },
      {
        id: 'hybrid-multicloud',
        moduleId: 'm09-cloud',
        title: 'Transit Gateway & Hybrid Cloud',
        subtitle: 'Scale beyond non-transitive VPC peering using hub-and-spoke Transit Gateways and Direct Connect.',
        durationMin: 9,
        difficulty: 'Advanced',
        prerequisites: ['Cloud VPC, Subnets, IGW & NAT'],
        objectives: [
          'Explain why VPC Peering is non-transitive and creates O(N^2) mesh pain at scale',
          'Consolidate dozens of VPCs and on-prem branches with a cloud Transit Gateway',
          'Compare Site-to-Site IPsec VPN with dedicated private fiber (Direct Connect / Cloud Interconnect)',
        ],
        realWorldApplication:
          'Financial institutions connect on-prem trading datacenters to AWS/GCP via dedicated 10G Direct Connect circuits with BGP failover to an IPsec VPN backup.',
        references: ['AWS Transit Gateway Architecture', 'Google Cloud Interconnect'],
        steps: [
          {
            id: 'hm1',
            shortTitle: 'Hub & Spoke',
            tag: 'TECHNIQUE',
            heading: 'Transit Gateway solves the non-transitive VPC peering mesh',
            paragraphs: [
              '`VPC Peering` links two VPCs directly, but it is **non-transitive**: if A peers with B and B peers with C, A still cannot talk to C. Linking 20 VPCs would require 190 separate peering connections!',
              'A `Transit Gateway` acts as a cloud-native regional hub router: attach every VPC, IPsec VPN, and `Direct Connect` dedicated fiber circuit once, and manage segmentation centrally via hub route tables.',
            ],
            metrics: [
              { label: 'VPC PEERING', value: 'Non-Transitive' },
              { label: 'TRANSIT GW', value: 'Hub-and-Spoke', tone: 'green' },
              { label: 'HYBRID LINK', value: 'Direct Connect 10G' },
              { label: 'BACKUP LINK', value: 'IPsec VPN (BGP)' },
              { label: 'RULE', value: 'Zero Overlapping CIDRs', tone: 'amber' },
            ],
            nodes: [
              { id: 'dc', label: 'On-Prem HQ', sublabel: '10.100.0.0/16', kind: 'router', x: 135, y: 220, highlight: 'amber' },
              { id: 'tgw', label: 'Transit Gateway', sublabel: 'Central Cloud Hub', kind: 'cloud', x: 400, y: 220, highlight: 'violet' },
              { id: 'v1', label: 'Prod VPC', sublabel: '10.1.0.0/16', kind: 'server', x: 660, y: 120, highlight: 'green' },
              { id: 'v2', label: 'Data VPC', sublabel: '10.2.0.0/16', kind: 'database', x: 660, y: 220, highlight: 'green' },
              { id: 'v3', label: 'Dev VPC', sublabel: '10.3.0.0/16', kind: 'server', x: 660, y: 320 },
            ],
            links: [
              { from: 'dc', to: 'tgw', label: 'Direct Connect / VPN', color: 'amber' },
              { from: 'tgw', to: 'v1', color: 'green' },
              { from: 'tgw', to: 'v2', color: 'green' },
              { from: 'tgw', to: 'v3' },
            ],
            flows: [
              { from: 'dc', to: 'tgw', label: 'BGP Private Fiber', kind: 'handshake', delaySec: 0 },
              { from: 'tgw', to: 'v1', label: 'Routed to Prod', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'hm-q1',
            prompt: 'Why is a cloud Transit Gateway preferred over point-to-point VPC Peering when connecting 15 VPCs and an on-prem data center?',
            options: [
              'VPC Peering is non-transitive and requires an N*(N-1)/2 full mesh; Transit Gateway provides centralized hub-and-spoke routing',
              'VPC Peering only supports UDP',
              'Transit Gateway allows overlapping identical CIDRs automatically',
              'VPC Peering requires physical cables',
            ],
            correctIndex: 0,
            explanation: 'Transit Gateway replaces an unmanageable full mesh of non-transitive peerings with a single hub router supporting VPCs, VPNs, and Direct Connect.',
          },
        ],
      },
      {
        id: 'kubernetes-container-networking',
        moduleId: 'm09-cloud',
        title: 'Kubernetes & Container Networking',
        subtitle: 'Pod IPs, CNI plugins (Cilium/Calico), ClusterIP Services, CoreDNS, Ingress, and NetworkPolicies.',
        durationMin: 11,
        difficulty: 'Advanced',
        prerequisites: ['Cloud VPC, Subnets, IGW & NAT'],
        objectives: [
          'Understand the Kubernetes flat Pod network model (every Pod gets a unique IP without NAT)',
          'Trace Service discovery via CoreDNS and kube-proxy / eBPF ClusterIP load balancing',
          'Isolate east-west Pod traffic with Kubernetes NetworkPolicy',
        ],
        realWorldApplication:
          'Debugging "Pod A can’t reach Service B" in Kubernetes requires checking CoreDNS, Service selector labels, Endpoints, CNI routes, and NetworkPolicies.',
        references: ['Kubernetes Networking Model Docs', 'CNCF CNI Specification'],
        steps: [
          {
            id: 'k8s1',
            shortTitle: 'Pod → Service',
            tag: 'PROTOCOL',
            heading: 'CNI flat Pod networking + stable ClusterIP abstractions',
            paragraphs: [
              'Containers are ephemeral — when a Pod restarts, its IP changes. Kubernetes solves this with a `Service (ClusterIP)`: a stable virtual IP + CoreDNS name (`payments.prod.svc.cluster.local`) that load-balances to healthy Pod endpoints via `eBPF` (Cilium) or `iptables`/`IPVS`.',
              'External HTTPS traffic enters through an `Ingress / Gateway API` controller, while `NetworkPolicy` acts as a zero-trust firewall between namespaces.',
            ],
            metrics: [
              { label: 'POD MODEL', value: 'Flat IP (No NAT)', tone: 'green' },
              { label: 'CNI PLUGINS', value: 'Cilium / Calico' },
              { label: 'DISCOVERY', value: 'CoreDNS (.svc)' },
              { label: 'L4 PROXY', value: 'eBPF / kube-proxy', tone: 'violet' },
              { label: 'L7 EDGE', value: 'Ingress / Gateway' },
            ],
            nodes: [
              { id: 'ing', label: 'Ingress Controller', sublabel: 'HTTPS /api', kind: 'firewall', x: 145, y: 220, highlight: 'amber' },
              { id: 'svc', label: 'ClusterIP Service', sublabel: '10.96.40.12:80', badge: 'eBPF LB', kind: 'router', x: 400, y: 220, highlight: 'violet' },
              { id: 'p1', label: 'Pod Replica 1', sublabel: '10.244.1.14', kind: 'container', x: 655, y: 145, highlight: 'green' },
              { id: 'p2', label: 'Pod Replica 2', sublabel: '10.244.2.29', kind: 'container', x: 655, y: 295, highlight: 'green' },
            ],
            links: [
              { from: 'ing', to: 'svc', label: 'CoreDNS Match', color: 'violet' },
              { from: 'svc', to: 'p1', label: 'CNI Pod Route', color: 'green' },
              { from: 'svc', to: 'p2', label: 'CNI Pod Route', color: 'green' },
            ],
            flows: [
              { from: 'ing', to: 'svc', label: 'GET /orders', kind: 'request', delaySec: 0 },
              { from: 'svc', to: 'p1', label: 'DNAT → 10.244.1.14', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'k8s-q1',
            prompt: 'Why do Kubernetes workloads connect to a Service ClusterIP/DNS name instead of hardcoding Pod IP addresses?',
            options: [
              'Pods do not have IP addresses',
              'Pods are ephemeral and receive new IPs on reschedule; Services provide a stable virtual IP and DNS endpoint',
              'ClusterIPs are publicly routable on the Internet',
              'Services replace TLS certificates',
            ],
            correctIndex: 1,
            explanation: 'Pods come and go during scaling and deployments, so Services maintain a stable virtual IP/DNS name dynamically backed by healthy Pod endpoints.',
          },
        ],
      },
    ],
  },
  {
    id: 'm10-troubleshooting',
    number: '10',
    title: 'Troubleshooting',
    folderColor: '#64728a',
    lessons: [
      {
        id: 'osi-troubleshooting-method',
        moduleId: 'm10-troubleshooting',
        title: 'OSI Troubleshooting Methodology',
        subtitle: 'Isolate any network outage in minutes using bottom-up, top-down, and divide-and-conquer binary search.',
        durationMin: 10,
        difficulty: 'Intermediate',
        prerequisites: ['OSI & TCP/IP Models', 'Routing Tables & Longest Prefix Match'],
        objectives: [
          'Execute Divide-and-Conquer troubleshooting starting at Layer 3 (ping & traceroute)',
          'Separate local LAN/gateway faults from DNS and remote firewall failures systematically',
          'Use `ip addr`, `ip route`, `arp`, `ping`, `traceroute`, and `dig` in exact diagnostic order',
        ],
        realWorldApplication:
          'During a P1 outage, guessing wastes precious minutes. A structured 5-command binary search pinpoints the broken OSI layer in under 60 seconds.',
        references: ['RFC 792 (ICMP Diagnostics)', 'Cisco Troubleshooting Methodology'],
        steps: [
          {
            id: 'tr1',
            shortTitle: 'Divide & Conquer',
            tag: 'LAB',
            heading: 'Start at Layer 3 — eliminate half the stack in one command',
            paragraphs: [
              'Instead of checking cables blindly (`Bottom-Up`) or staring at browser logs (`Top-Down`), seasoned engineers start in the middle at **Layer 3**: `ping 1.1.1.1`.',
              'If `ping 1.1.1.1` succeeds, **Layers 1, 2, and 3 are healthy** — jump straight upward to DNS (`dig`), Firewall/Ports (`curl`/`ss`), or TLS! If it fails, step downward: ping your Default Gateway → check `ip route` → check `ip addr` / link LED.',
            ],
            keyIdea:
              'Head to the Practice tab → Troubleshooting Labs to solve 5 realistic interactive incident tickets using this exact method!',
            metrics: [
              { label: 'TEST 1', value: 'ping 127.0.0.1 (Stack)' },
              { label: 'TEST 2', value: 'ping Gateway (L1–L2)' },
              { label: 'TEST 3', value: 'ping 1.1.1.1 (L3 WAN)', tone: 'green' },
              { label: 'TEST 4', value: 'dig domain (L7 DNS)', tone: 'violet' },
              { label: 'TEST 5', value: 'curl -v (L4/L7 App)' },
            ],
            nodes: [
              { id: 'pc', label: 'Host Stack', sublabel: '1. ping 127.0.0.1', kind: 'laptop', x: 120, y: 220, highlight: 'green' },
              { id: 'gw', label: 'Gateway', sublabel: '2. ping GW', kind: 'router', x: 315, y: 220, highlight: 'green' },
              { id: 'wan', label: 'Remote IP', sublabel: '3. ping 1.1.1.1', kind: 'cloud', x: 510, y: 220, highlight: 'amber' },
              { id: 'dns', label: 'DNS & App', sublabel: '4. dig + curl', kind: 'dns', x: 695, y: 220, highlight: 'violet' },
            ],
            links: [
              { from: 'pc', to: 'gw', color: 'green' },
              { from: 'gw', to: 'wan', color: 'amber' },
              { from: 'wan', to: 'dns', color: 'violet' },
            ],
            flows: [
              { from: 'pc', to: 'gw', label: 'L2 OK ✓', kind: 'response', delaySec: 0 },
              { from: 'gw', to: 'wan', label: 'L3 OK ✓', kind: 'request', delaySec: 0.7 },
              { from: 'wan', to: 'dns', label: 'Check L7', kind: 'handshake', delaySec: 1.4 },
            ],
          },
        ],
        quiz: [
          {
            id: 'tr-q1',
            prompt: 'A workstation can ping 8.8.8.8 cleanly, but browsers fail with ERR_NAME_NOT_RESOLVED. Which layers have you already proven healthy?',
            options: [
              'Only Layer 7',
              'Layers 1, 2, and 3 (Physical, Ethernet/Wi-Fi, and IP Routing)',
              'Only DNS',
              'None — check the Ethernet cable first',
            ],
            correctIndex: 1,
            explanation: 'Successful ICMP echo to an external IP proves physical connectivity, L2 framing, gateway ARP, and L3 routing all work — isolating the issue to Layer 7 DNS.',
          },
        ],
      },
      {
        id: 'packet-capture-mtu',
        moduleId: 'm10-troubleshooting',
        title: 'Packet Capture, MTU & Latency',
        subtitle: 'Read tcpdump/Wireshark traces, spot TCP retransmissions, and catch PMTUD black holes.',
        durationMin: 10,
        difficulty: 'Advanced',
        prerequisites: ['OSI Troubleshooting Methodology'],
        objectives: [
          'Diagnose Path MTU Discovery (PMTUD) black holes over VPN/VXLAN tunnels',
          'Identify TCP RST, Dup-ACK, Zero-Window, and DNS NXDOMAIN anomalies in packet captures',
          'Separate local Wi-Fi latency from upstream WAN routing delay with MTR/traceroute',
        ],
        realWorldApplication:
          'When "the network feels slow" or "small API calls work while file uploads hang," a 10-second `tcpdump` capture tells the objective ground truth.',
        references: ['RFC 1191 (Path MTU Discovery)', 'Wireshark Display Filter Reference'],
        steps: [
          {
            id: 'pc1',
            shortTitle: 'PMTUD & PCAP',
            tag: 'PROBLEM',
            heading: 'Packets don’t lie: catching silent MTU black holes',
            paragraphs: [
              'Standard Ethernet MTU is `1,500 bytes`. Add an IPsec or VXLAN tunnel header, and the inner path only fits `~1,420 bytes`. If a firewall drops `ICMP Type 3 Code 4 (Fragmentation Needed)`, large TCP segments vanish silently while tiny pings pass!',
              'In `tcpdump` / `Wireshark`, filter `tcp.analysis.retransmission` or `tcp.flags.reset == 1` to instantly spot drops, firewall resets, or stalled receiver windows (`tcp.window_size == 0`).',
            ],
            metrics: [
              { label: 'ETHERNET MTU', value: '1,500 B' },
              { label: 'VPN TUNNEL MTU', value: '1,420 B', tone: 'amber' },
              { label: 'BLOCKED ICMP', value: 'Type 3 Code 4', tone: 'coral' },
              { label: 'QUICK FIX', value: 'TCP MSS Clamping', tone: 'green' },
              { label: 'TEST CMD', value: 'ping -M do -s 1472' },
            ],
            nodes: [
              { id: 's', label: 'API Client', sublabel: 'Sends 1500B (DF=1)', kind: 'laptop', x: 145, y: 220 },
              { id: 'vpn', label: 'VPN Gateway', sublabel: 'Tunnel MTU 1420B', badge: 'Clamp MSS!', kind: 'firewall', x: 400, y: 220, highlight: 'coral' },
              { id: 'd', label: 'Cloud Server', sublabel: 'Waiting for Data', kind: 'server', x: 655, y: 220 },
            ],
            links: [
              { from: 's', to: 'vpn', label: '1500B Frame', color: 'coral' },
              { from: 'vpn', to: 'd', label: '1420B Max', color: 'amber', dashed: true },
            ],
            flows: [
              { from: 's', to: 'vpn', label: '1500B DF=1 (Dropped!)', kind: 'alert', delaySec: 0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'pc-q1',
            prompt: 'Why do small pings work over a VPN while large HTTPS transfers stall when ICMP Type 3 Code 4 is blocked?',
            options: [
              'HTTPS uses UDP',
              'Path MTU Discovery (PMTUD) relies on ICMP Fragmentation Needed messages to lower packet sizes below the tunnel MTU',
              'VPNs block TCP port 443',
              'Ethernet cannot carry more than 500 bytes',
            ],
            correctIndex: 1,
            explanation: 'Without ICMP Type 3 Code 4 feedback (or TCP MSS clamping), oversized DF=1 TCP segments are silently dropped at the narrower tunnel interface.',
          },
        ],
      },
      {
        id: 'production-outage-playbook',
        moduleId: 'm10-troubleshooting',
        title: 'Production Outage Playbook',
        subtitle: 'Diagnose VLAN trunk drops, asymmetric routing, duplicate IPs, and firewall blocks like a Principal NetEng.',
        durationMin: 10,
        difficulty: 'Advanced',
        prerequisites: ['Packet Capture, MTU & Latency'],
        objectives: [
          'Trace silent drops caused by asymmetric routing through stateful firewalls',
          'Catch duplicate IP conflicts via ARP flapping and switch MACFLAP logs',
          'Monitor golden network telemetry: interface errors, CRC drops, BGP session state, and synthetic RTT probes',
        ],
        realWorldApplication:
          'Proactive telemetry (SNMP/gNMI interface CRC counters, BGP neighbor alerts, and synthetic probes) catches degrading optics and flapping links before users open a ticket.',
        references: ['RFC 3411 (SNMPv3)', 'SRE Network Monitoring Practices'],
        steps: [
          {
            id: 'op1',
            shortTitle: 'Asymmetric Drop',
            tag: 'PROBLEM',
            heading: 'Asymmetric routing breaks stateful firewalls',
            paragraphs: [
              'If outbound `SYN` travels through `Firewall A`, but the return `SYN-ACK` routes back through `Firewall B`, Firewall B has never seen the `SYN` — so its stateful engine silently **drops the reply**!',
              'Production playbooks verify symmetric routing (or HA state sync between firewalls), audit trunk allowed-VLAN lists, and alert on interface CRC/input errors.',
            ],
            keyIdea:
              'Head to Net Lab to build your own topologies, unplug cables, inspect MAC/ARP tables, and test every command in the simulated terminal!',
            metrics: [
              { label: 'OUTBOUND PATH', value: 'Via FW-A (SYN)' },
              { label: 'RETURN PATH', value: 'Via FW-B (No State!)', tone: 'coral' },
              { label: 'RESULT', value: 'Silent Drop', tone: 'coral' },
              { label: 'FIX', value: 'State Sync / Symm.', tone: 'green' },
              { label: 'COURSE STATUS', value: 'Mastery Ready', tone: 'green' },
            ],
            nodes: [
              { id: 'c', label: 'Client', sublabel: 'SYN →', kind: 'laptop', x: 135, y: 220 },
              { id: 'fa', label: 'Firewall A', sublabel: 'Has SYN State', kind: 'firewall', x: 400, y: 125, highlight: 'green' },
              { id: 'fb', label: 'Firewall B', sublabel: 'No State → DROP!', badge: 'Asymmetric!', kind: 'firewall', x: 400, y: 315, highlight: 'coral' },
              { id: 's', label: 'Server', sublabel: '← SYN-ACK', kind: 'server', x: 660, y: 220 },
            ],
            links: [
              { from: 'c', to: 'fa', color: 'green' },
              { from: 'fa', to: 's', color: 'green' },
              { from: 's', to: 'fb', color: 'coral', dashed: true },
              { from: 'fb', to: 'c', color: 'coral', dashed: true },
            ],
            flows: [
              { from: 'c', to: 's', label: 'SYN via FW-A', kind: 'request', delaySec: 0 },
              { from: 's', to: 'fb', label: 'SYN-ACK Dropped!', kind: 'alert', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'op-q1',
            prompt: 'Why does asymmetric routing cause connection timeouts when two unsynchronized stateful firewalls sit in parallel?',
            options: [
              'Stateful firewalls drop return packets (like SYN-ACK) if they did not observe the initial outbound SYN',
              'Ethernet cables only transmit in one direction',
              'IPv4 requires symmetric paths by RFC',
              'DNS blocks parallel firewalls',
            ],
            correctIndex: 0,
            explanation: 'A stateful firewall must see the initial handshake to create a session entry; if return traffic hits a second firewall without shared state sync, it drops the packet as invalid.',
          },
        ],
      },
    ],
  },
];
