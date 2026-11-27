import { CurriculumModule } from './types';

export const CORE_MODULES: CurriculumModule[] = [
  {
    id: 'm00-fundamentals',
    number: '00',
    title: 'Fundamentals',
    folderColor: '#4caf50',
    lessons: [
      {
        id: 'packet-journey',
        moduleId: 'm00-fundamentals',
        title: 'How a Packet Travels',
        subtitle: 'Follow a single request across LAN, switch, router, and WAN — hop by hop.',
        durationMin: 10,
        difficulty: 'Beginner',
        prerequisites: ['None — designed for complete beginners'],
        objectives: [
          'Distinguish LAN, WAN, MAN, and PAN scopes',
          'See how switches forward inside a LAN while routers bridge subnets',
          'Trace DNS lookup, TCP handshake, and HTTP request/response latency',
          'Contrast client-server and peer-to-peer communication models',
        ],
        realWorldApplication:
          'Every time you load a web app, push to Git, or join a video call, your OS slices data into packets that traverse local Ethernet/Wi-Fi switches, your ISP edge router, and distant server networks in milliseconds.',
        references: ['RFC 791 (IPv4)', 'IEEE 802.3 (Ethernet)', 'RFC 1035 (DNS)'],
        steps: [
          {
            id: 's1',
            shortTitle: 'Hit Enter',
            tag: 'PROBLEM',
            heading: 'A user clicks a link — what actually moves on the wire?',
            paragraphs: [
              'A computer network connects independent hosts so they can exchange structured digital messages called packets. Without networking, every machine is an isolated island.',
              'You type `https://app.netlab.academy` on your laptop inside your local area network (`LAN`). Roughly 85 milliseconds later, the page renders. Let us trace every hop in between.',
            ],
            keyIdea:
              'Networking is layered teamwork: local devices move frames across cables, while routers steer packets across continents.',
            metrics: [
              { label: 'SCOPE', value: 'LAN' },
              { label: 'DNS LOOKUP', value: '—' },
              { label: 'HANDSHAKE', value: '—' },
              { label: 'HOP COUNT', value: '0' },
              { label: 'TOTAL RTT', value: '—' },
            ],
            nodes: [
              { id: 'you', label: 'Your Laptop', sublabel: '192.168.1.10', badge: 'https://app.netlab.academy', kind: 'laptop', x: 400, y: 225, highlight: 'green' },
            ],
            links: [],
            flows: [],
            legend: [
              { label: 'request', kind: 'request' },
              { label: 'response', kind: 'response' },
              { label: 'handshake', kind: 'handshake' },
            ],
            inspectPacket: [
              { layer: 'L7 App', name: 'URL Input', value: 'https://app.netlab.academy/', notes: 'Browser parses scheme, hostname, and path.' },
              { layer: 'L3 IP', name: 'Source IP', value: '192.168.1.10/24', notes: 'Private RFC 1918 LAN address assigned via DHCP.' },
            ],
          },
          {
            id: 's2',
            shortTitle: 'Local Switch',
            tag: 'CONCEPT',
            heading: 'Crossing the LAN through an Ethernet switch',
            paragraphs: [
              'Your laptop connects to a local `Switch` (or Wi-Fi Access Point bridged to one) covering a single office or home — a Local Area Network (`LAN`).',
              'Inside the LAN, devices speak Ethernet frames addressed by hardware `MAC` addresses. Because the destination server is outside `192.168.1.0/24`, your laptop addresses the frame to its `Default Gateway` router.',
            ],
            whatChanged: [
              'Added Access Switch (Layer 2 forwarding)',
              'Added Default Gateway Router (192.168.1.1)',
              'LAN latency: ~1 ms across copper/Wi-Fi',
            ],
            metrics: [
              { label: 'SCOPE', value: 'LAN → Edge' },
              { label: 'DNS LOOKUP', value: 'Pending' },
              { label: 'HANDSHAKE', value: '—' },
              { label: 'HOP COUNT', value: '1' },
              { label: 'TOTAL RTT', value: '1 ms' },
            ],
            nodes: [
              { id: 'you', label: 'Laptop', sublabel: '192.168.1.10', kind: 'laptop', x: 165, y: 250, highlight: 'green' },
              { id: 'sw', label: 'LAN Switch', sublabel: 'Layer 2', kind: 'switch', x: 390, y: 210 },
              { id: 'rtr', label: 'Edge Router', sublabel: '192.168.1.1', kind: 'router', x: 615, y: 170, highlight: 'amber' },
            ],
            links: [
              { from: 'you', to: 'sw', label: '1 Gbps Eth' },
              { from: 'sw', to: 'rtr', label: 'Uplink' },
            ],
            flows: [
              { from: 'you', to: 'sw', label: 'Eth Frame', kind: 'request', delaySec: 0 },
              { from: 'sw', to: 'rtr', label: 'Forward → GW', kind: 'request', delaySec: 0.9 },
            ],
            legend: [
              { label: 'request', kind: 'request' },
              { label: 'response', kind: 'response' },
              { label: 'handshake', kind: 'handshake' },
            ],
            inspectPacket: [
              { layer: 'L2 Eth', name: 'Src → Dst MAC', value: 'AA:BB:CC:00:01 → 00:50:56:GW:01', notes: 'Frame goes to router MAC, NOT remote server MAC.' },
              { layer: 'L3 IP', name: 'Dst IP', value: '8.8.8.8 (DNS)', notes: 'IP header keeps the ultimate target IP.' },
            ],
          },
          {
            id: 's3',
            shortTitle: 'DNS Resolve',
            tag: 'PROTOCOL',
            heading: 'Translating a domain name into an IP address',
            paragraphs: [
              'Routers do not understand English names like `app.netlab.academy` — they route numeric IP addresses. Your laptop sends a `UDP/53` query to a recursive `DNS Resolver`.',
              'If cached, the resolver answers in ~15 ms with an `A` record (`93.184.216.34`). If uncached, it queries Root, `.academy` TLD, and Authoritative nameservers across the Wide Area Network (`WAN`).',
            ],
            keyIdea:
              'DNS turns human-readable names into routable IP addresses and caches answers using a Time-To-Live (TTL) timer.',
            whatChanged: [
              'Added Recursive DNS Resolver (WAN)',
              'Resolved app.netlab.academy → 93.184.216.34 (+18 ms)',
            ],
            metrics: [
              { label: 'SCOPE', value: 'WAN (DNS)' },
              { label: 'DNS LOOKUP', value: '18 ms', tone: 'green' },
              { label: 'HANDSHAKE', value: '—' },
              { label: 'HOP COUNT', value: '3' },
              { label: 'TOTAL RTT', value: '19 ms' },
            ],
            nodes: [
              { id: 'you', label: 'Laptop', sublabel: '192.168.1.10', kind: 'laptop', x: 140, y: 270 },
              { id: 'rtr', label: 'Edge Router', sublabel: 'NAT + Gateway', kind: 'router', x: 375, y: 215 },
              { id: 'dns', label: 'DNS Resolver', sublabel: '1.1.1.1:53', badge: 'A → 93.184.216.34', kind: 'dns', x: 630, y: 120, highlight: 'violet' },
            ],
            links: [
              { from: 'you', to: 'rtr' },
              { from: 'rtr', to: 'dns', label: 'UDP 53' },
            ],
            flows: [
              { from: 'you', to: 'dns', label: 'Query A?', kind: 'request', delaySec: 0 },
              { from: 'dns', to: 'you', label: '93.184.216.34', kind: 'response', delaySec: 1.1 },
            ],
            legend: [
              { label: 'request', kind: 'request' },
              { label: 'response', kind: 'response' },
              { label: 'handshake', kind: 'handshake' },
            ],
            inspectPacket: [
              { layer: 'L4 UDP', name: 'Port', value: '51822 → 53', notes: 'Stateless UDP avoids handshake delay for tiny DNS queries.' },
              { layer: 'L7 DNS', name: 'Answer', value: 'A 93.184.216.34 (TTL 300s)', notes: 'Cached locally for 5 minutes.' },
            ],
          },
          {
            id: 's4',
            shortTitle: 'TCP + TLS',
            tag: 'PROTOCOL',
            heading: 'Opening a reliable, encrypted tunnel to the server',
            paragraphs: [
              'Before sending private HTTP data, client and server establish a reliable `TCP` connection (`SYN → SYN-ACK → ACK`, 1 round trip) and negotiate `TLS 1.3` encryption keys (+1 round trip).',
              'This illustrates the `Client-Server` architecture: your browser initiates requests, while the always-on Web Server listens on TCP port `443` and serves thousands of concurrent clients.',
            ],
            misconception:
              'Many beginners think a single HTTP request takes only 1 round trip. On a cold connection, DNS + TCP + TLS add 3 round trips before the first byte of HTML is requested.',
            whatChanged: [
              'Added Origin Web Server (93.184.216.34:443)',
              'TCP 3-Way Handshake + TLS 1.3 (+44 ms)',
            ],
            metrics: [
              { label: 'SCOPE', value: 'Client-Server' },
              { label: 'DNS LOOKUP', value: '18 ms' },
              { label: 'HANDSHAKE', value: '44 ms', tone: 'violet' },
              { label: 'HOP COUNT', value: '6' },
              { label: 'TOTAL RTT', value: '63 ms' },
            ],
            nodes: [
              { id: 'you', label: 'Laptop', sublabel: 'Client', kind: 'laptop', x: 130, y: 265 },
              { id: 'rtr', label: 'Edge Router', sublabel: 'WAN Hop', kind: 'router', x: 350, y: 225 },
              { id: 'dns', label: 'DNS', sublabel: 'Cached', kind: 'dns', x: 375, y: 95, dimmed: true },
              { id: 'srv', label: 'Web Server', sublabel: '93.184.216.34:443', badge: 'TLS 1.3 Ready', kind: 'server', x: 645, y: 185, highlight: 'green' },
            ],
            links: [
              { from: 'you', to: 'rtr' },
              { from: 'rtr', to: 'dns', dashed: true },
              { from: 'rtr', to: 'srv', label: 'WAN Fiber', color: 'violet' },
            ],
            flows: [
              { from: 'you', to: 'srv', label: 'SYN / ClientHello', kind: 'handshake', delaySec: 0 },
              { from: 'srv', to: 'you', label: 'SYN-ACK / Cert', kind: 'handshake', delaySec: 1.0 },
            ],
            legend: [
              { label: 'request', kind: 'request' },
              { label: 'response', kind: 'response' },
              { label: 'handshake', kind: 'handshake' },
            ],
            inspectPacket: [
              { layer: 'L3 IP', name: 'Src → Dst', value: '203.0.113.5 → 93.184.216.34', notes: 'Edge router NAT translates private LAN IP to public IP.' },
              { layer: 'L4 TCP', name: 'Flags', value: 'SYN=1, Seq=100450', notes: 'Synchronizes sequence numbers for ordered delivery.' },
            ],
          },
          {
            id: 's5',
            shortTitle: 'HTTP Reply',
            tag: 'TECHNIQUE',
            heading: 'Data flows back as segmented packets',
            paragraphs: [
              'Over the encrypted tunnel, your browser sends `GET /lessons`. The server queries its backend database and streams back a `200 OK` HTML/JSON response split into `1,500-byte` MTU packets.',
              'Unlike `Peer-to-Peer` (P2P) networks where every node acts as both client and server (e.g., BitTorrent), central servers scale cleanly with load balancers and CDNs.',
            ],
            whatChanged: [
              'Added App Database behind Web Server',
              'HTTP GET + 200 OK download (+22 ms)',
            ],
            metrics: [
              { label: 'SCOPE', value: 'End-to-End' },
              { label: 'DNS LOOKUP', value: '18 ms' },
              { label: 'HANDSHAKE', value: '44 ms' },
              { label: 'DOWNLOAD', value: '22 ms', tone: 'green' },
              { label: 'TOTAL RTT', value: '85 ms', tone: 'green' },
            ],
            nodes: [
              { id: 'you', label: 'Laptop', sublabel: 'Rendered!', kind: 'laptop', x: 115, y: 270, highlight: 'green' },
              { id: 'rtr', label: 'ISP WAN', sublabel: '6 Hops', kind: 'router', x: 315, y: 230 },
              { id: 'srv', label: 'Web Server', sublabel: 'HTTPS 443', kind: 'server', x: 525, y: 185, highlight: 'green' },
              { id: 'db', label: 'Database', sublabel: 'Internal LAN', kind: 'database', x: 695, y: 265 },
            ],
            links: [
              { from: 'you', to: 'rtr' },
              { from: 'rtr', to: 'srv', color: 'green' },
              { from: 'srv', to: 'db', label: 'SQL' },
            ],
            flows: [
              { from: 'you', to: 'srv', label: 'GET /lessons', kind: 'request', delaySec: 0 },
              { from: 'srv', to: 'db', label: 'Query', kind: 'request', delaySec: 0.7 },
              { from: 'srv', to: 'you', label: '200 OK (HTML)', kind: 'response', delaySec: 1.4 },
            ],
            legend: [
              { label: 'request', kind: 'request' },
              { label: 'response', kind: 'response' },
              { label: 'handshake', kind: 'handshake' },
            ],
            inspectPacket: [
              { layer: 'L7 HTTP', name: 'Response', value: 'HTTP/2 200 OK (18.4 KB)', notes: 'Split across ~13 TCP segments of 1,460 bytes MSS.' },
              { layer: 'L3 IP', name: 'TTL', value: '58 (started at 64)', notes: 'Decremented by 1 at each of the 6 routers along the path.' },
            ],
          },
          {
            id: 's6',
            shortTitle: 'Recap & Quiz',
            tag: 'RECAP',
            heading: 'Four network scopes & key takeaways',
            paragraphs: [
              'Networks scale by geographic footprint: `PAN` (Bluetooth/USB within 10 m), `LAN` (home/campus Ethernet & Wi-Fi), `MAN` (metro fiber linking city sites), and `WAN` (global ISP backbones).',
              'Every connection balances addressing (MAC vs IP), delivery mode (Unicast, Multicast, Broadcast, Anycast), and latency budget. Complete the knowledge check below to lock this in!',
            ],
            keyIdea:
              'Master the path: Client → Switch (MAC) → Router (IP) → DNS → Server. Every advanced topic in this academy zooms into one link of this chain.',
            metrics: [
              { label: 'PAN', value: '< 10 m' },
              { label: 'LAN', value: '1 Building' },
              { label: 'MAN', value: '1 City' },
              { label: 'WAN', value: 'Global' },
              { label: 'STATUS', value: 'Ready', tone: 'green' },
            ],
            nodes: [
              { id: 'you', label: 'PAN / LAN', sublabel: 'Local Edge', kind: 'laptop', x: 145, y: 255, highlight: 'green' },
              { id: 'sw', label: 'Campus Switch', sublabel: 'L2 Frames', kind: 'switch', x: 350, y: 210 },
              { id: 'rtr', label: 'MAN / WAN', sublabel: 'L3 Routers', kind: 'router', x: 540, y: 170, highlight: 'amber' },
              { id: 'srv', label: 'Cloud Server', sublabel: 'Anycast Edge', kind: 'cloud', x: 690, y: 245, highlight: 'violet' },
            ],
            links: [
              { from: 'you', to: 'sw' },
              { from: 'sw', to: 'rtr' },
              { from: 'rtr', to: 'srv', color: 'green' },
            ],
            flows: [
              { from: 'you', to: 'srv', label: 'Unicast Stream', kind: 'request', delaySec: 0 },
              { from: 'srv', to: 'you', label: 'Verified ACK', kind: 'response', delaySec: 1.0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'q1',
            prompt: 'Which device forwards packets between two different IP subnets (e.g., your home LAN and your ISP)?',
            options: ['Layer 2 Ethernet Switch', 'Router (Default Gateway)', 'Passive Patch Panel', 'Bluetooth PAN Adapter'],
            correctIndex: 1,
            explanation: 'Routers operate at Layer 3 using IP routing tables to forward packets between distinct subnets, whereas switches forward Ethernet frames inside a single LAN.',
          },
          {
            id: 'q2',
            prompt: 'What is the primary role of DNS before your browser opens a TCP connection to app.netlab.academy?',
            options: [
              'Encrypting the HTTP payload with AES-256',
              'Assigning a MAC address to your laptop',
              'Resolving the domain name to its routable IP address',
              'Compressing images to reduce bandwidth',
            ],
            correctIndex: 2,
            explanation: 'DNS maps human-friendly domain names to IPv4 (A) or IPv6 (AAAA) addresses so routers know where to forward packets.',
          },
        ],
      },
      {
        id: 'bandwidth-latency-jitter',
        moduleId: 'm00-fundamentals',
        title: 'Bandwidth, Latency & Jitter',
        subtitle: 'Why a 1 Gbps link can still feel sluggish — capacity vs delay, jitter, and loss.',
        durationMin: 8,
        difficulty: 'Beginner',
        prerequisites: ['How a Packet Travels'],
        objectives: [
          'Separate theoretical bandwidth from real-world goodput/throughput',
          'Break latency into propagation, transmission, queuing, and processing delay',
          'Explain why jitter breaks VoIP/gaming more than steady latency',
          'Understand how even 1% packet loss collapses TCP throughput',
        ],
        realWorldApplication:
          'Streaming 4K video relies on high throughput (and buffers out jitter), whereas real-time video calls and competitive gaming demand low latency and near-zero jitter.',
        references: ['RFC 2544 (Benchmarking)', 'RFC 3393 (IP Packet Delay Variation)'],
        steps: [
          {
            id: 'bl1',
            shortTitle: 'Pipe Width',
            tag: 'CONCEPT',
            heading: 'Bandwidth is pipe width; latency is travel time',
            paragraphs: [
              '`Bandwidth` is the maximum theoretical bit rate of a link (e.g., `1 Gbps`). `Throughput` is the actual rate achieved after protocol headers, congestion, and retransmissions.',
              '`Latency` (measured as Round-Trip Time `RTT` in milliseconds) is how long a packet takes to travel from source to destination and back — bounded physically by the speed of light in fiber (~200,000 km/s).',
            ],
            keyIdea:
              'Adding more lanes to a highway (bandwidth) lets more cars drive side by side, but it does not reduce the minimum time for one car to cross the country (latency).',
            metrics: [
              { label: 'BANDWIDTH', value: '1,000 Mbps' },
              { label: 'THROUGHPUT', value: '940 Mbps', tone: 'green' },
              { label: 'PROPAGATION', value: '24 ms' },
              { label: 'JITTER', value: '0.8 ms' },
              { label: 'PACKET LOSS', value: '0.0%' },
            ],
            nodes: [
              { id: 'c', label: 'Client (NYC)', sublabel: '1 Gbps NIC', kind: 'laptop', x: 155, y: 245, highlight: 'green' },
              { id: 'r', label: 'Transatlantic', sublabel: '5,500 km Fiber', kind: 'router', x: 400, y: 205 },
              { id: 's', label: 'Server (LON)', sublabel: '10 Gbps NIC', kind: 'server', x: 645, y: 165, highlight: 'blue' },
            ],
            links: [
              { from: 'c', to: 'r', label: '1 Gbps' },
              { from: 'r', to: 's', label: '~70 ms RTT', color: 'green' },
            ],
            flows: [
              { from: 'c', to: 's', label: '1500B Packet', kind: 'request', delaySec: 0 },
              { from: 's', to: 'c', label: 'ACK (70 ms)', kind: 'response', delaySec: 1.0 },
            ],
          },
          {
            id: 'bl2',
            shortTitle: 'Queuing & Jitter',
            tag: 'PROBLEM',
            heading: 'Congestion queues create unpredictable jitter',
            paragraphs: [
              'When bursty traffic fills a router buffer faster than the egress link can drain it, packets wait in queue (`bufferbloat`).',
              '`Jitter` is the variance in arrival delay between consecutive packets. If Packet 1 arrives in 20 ms and Packet 2 takes 95 ms, VoIP audio stutters and drops out.',
            ],
            whatChanged: [
              'Router queue reached 85% saturation',
              'Jitter spiked from 0.8 ms → 42 ms',
            ],
            metrics: [
              { label: 'BANDWIDTH', value: '100 Mbps' },
              { label: 'THROUGHPUT', value: '98 Mbps', tone: 'amber' },
              { label: 'QUEUE DELAY', value: '+55 ms', tone: 'amber' },
              { label: 'JITTER', value: '42 ms', tone: 'coral' },
              { label: 'PACKET LOSS', value: '0.4%' },
            ],
            nodes: [
              { id: 'c', label: 'VoIP Call', sublabel: 'UDP 20ms pacing', kind: 'laptop', x: 150, y: 250 },
              { id: 'r', label: 'Congested Router', sublabel: 'Queue 85% Full!', badge: 'Bufferbloat', kind: 'router', x: 400, y: 200, highlight: 'amber' },
              { id: 's', label: 'Media Server', sublabel: 'Audio Choppy', kind: 'server', x: 650, y: 165, highlight: 'coral' },
            ],
            links: [
              { from: 'c', to: 'r', label: '1 Gbps' },
              { from: 'r', to: 's', label: 'Saturated WAN', color: 'amber' },
            ],
            flows: [
              { from: 'c', to: 'r', label: 'RTP #1', kind: 'request', delaySec: 0 },
              { from: 'r', to: 's', label: 'Delayed +55ms', kind: 'alert', delaySec: 0.9 },
            ],
          },
          {
            id: 'bl3',
            shortTitle: 'Packet Loss',
            tag: 'TECHNIQUE',
            heading: 'Why 2% packet loss slashes TCP speed by 80%',
            paragraphs: [
              'When a router buffer overflows (tail drop) or Wi-Fi interference corrupts a frame, packets are silently discarded (`Packet Loss`).',
              'TCP interprets loss as network congestion, triggers retransmission, and halves its sending window (`cwnd`). Fixing packet loss or adding `QoS` / `FQ-CoDel` queue management restores full throughput.',
            ],
            misconception:
              'Upgrading from 200 Mbps to 1 Gbps will NOT fix choppy Zoom calls if the problem is Wi-Fi interference causing 3% packet loss and 50 ms jitter.',
            metrics: [
              { label: 'BANDWIDTH', value: '1,000 Mbps' },
              { label: 'THROUGHPUT', value: '185 Mbps', tone: 'coral' },
              { label: 'RTT', value: '72 ms' },
              { label: 'RETRANSMITS', value: 'High', tone: 'coral' },
              { label: 'PACKET LOSS', value: '2.1%', tone: 'coral' },
            ],
            nodes: [
              { id: 'c', label: 'Sender', sublabel: 'cwnd halved!', kind: 'laptop', x: 150, y: 250 },
              { id: 'r', label: 'Noisy Wi-Fi / Edge', sublabel: 'Dropping 2.1%', badge: 'DROP!', kind: 'wifi', x: 400, y: 205, highlight: 'coral' },
              { id: 's', label: 'Receiver', sublabel: 'Dup ACK → Retx', kind: 'server', x: 650, y: 170 },
            ],
            links: [
              { from: 'c', to: 'r', color: 'coral', dashed: true },
              { from: 'r', to: 's' },
            ],
            flows: [
              { from: 'c', to: 'r', label: 'Seq 4096 (Lost)', kind: 'alert', delaySec: 0 },
              { from: 's', to: 'c', label: '3× Dup ACK', kind: 'response', delaySec: 1.0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'bl-q1',
            prompt: 'Which metric specifically measures the variation in arrival time between consecutive packets?',
            options: ['Bandwidth', 'Throughput', 'Jitter', 'MTU'],
            correctIndex: 2,
            explanation: 'Jitter (IP Packet Delay Variation) quantifies how inconsistently packets arrive, which directly degrades real-time audio and video.',
          },
        ],
      },
      {
        id: 'topologies-casting',
        moduleId: 'm00-fundamentals',
        title: 'Topologies & Delivery Modes',
        subtitle: 'Star, mesh, spine-leaf infrastructure plus unicast, multicast, broadcast, and anycast.',
        durationMin: 8,
        difficulty: 'Beginner',
        prerequisites: ['How a Packet Travels'],
        objectives: [
          'Compare Star, Full Mesh, Bus/Ring, and modern Spine-Leaf topologies',
          'Identify Unicast (1-to-1), Broadcast (1-to-all), Multicast (1-to-group), and Anycast (1-to-nearest)',
          'Distinguish modems, access points, switches, and routers',
        ],
        realWorldApplication:
          'Cloudflare and Google DNS (`1.1.1.1` and `8.8.8.8`) use BGP Anycast so every user on Earth automatically routes to the nearest edge data center using the exact same IP address.',
        references: ['RFC 4786 (Anycast)', 'RFC 1112 (IP Multicast)'],
        steps: [
          {
            id: 'tc1',
            shortTitle: 'Star & Mesh',
            tag: 'CONCEPT',
            heading: 'Physical topologies balance cost against resilience',
            paragraphs: [
              'Most offices use a `Star` topology: every workstation cables to a central switch. A single cut cable only affects one desk, though the central switch becomes a single point of failure unless redundant.',
              'Core backbones use `Mesh` or `Spine-Leaf` topologies so any switch or fiber cut immediately fails over to an alternate equal-cost path.',
            ],
            metrics: [
              { label: 'TOPOLOGY', value: 'Star / Mesh' },
              { label: 'REDUNDANCY', value: 'Dual Uplink', tone: 'green' },
              { label: 'SINGLE SPOF', value: 'Eliminated' },
              { label: 'DEVICES', value: 'SW + RTR + AP' },
              { label: 'MODE', value: 'Unicast' },
            ],
            nodes: [
              { id: 'pc1', label: 'Desktop', sublabel: 'Copper', kind: 'laptop', x: 135, y: 140 },
              { id: 'ap', label: 'Wi-Fi AP', sublabel: '802.11ax', kind: 'wifi', x: 135, y: 295 },
              { id: 'sw', label: 'Core Switch', sublabel: 'Star Hub', kind: 'switch', x: 400, y: 215, highlight: 'green' },
              { id: 'r1', label: 'Router A', sublabel: 'ISP 1', kind: 'router', x: 645, y: 140 },
              { id: 'r2', label: 'Router B', sublabel: 'ISP 2', kind: 'router', x: 645, y: 295 },
            ],
            links: [
              { from: 'pc1', to: 'sw' },
              { from: 'ap', to: 'sw' },
              { from: 'sw', to: 'r1', color: 'green' },
              { from: 'sw', to: 'r2', color: 'green' },
              { from: 'r1', to: 'r2', dashed: true, label: 'Failover' },
            ],
            flows: [
              { from: 'pc1', to: 'r1', label: 'Primary Path', kind: 'request', delaySec: 0 },
              { from: 'ap', to: 'r2', label: 'Redundant Path', kind: 'response', delaySec: 0.8 },
            ],
          },
          {
            id: 'tc2',
            shortTitle: 'Cast Modes',
            tag: 'PROTOCOL',
            heading: 'Unicast, Broadcast, Multicast, and Anycast',
            paragraphs: [
              '`Unicast` delivers 1-to-1 (most web traffic). `Broadcast` (`FF:FF:FF:FF:FF:FF` / `255.255.255.255`) hits every host in the LAN (used by ARP and DHCP Discover, stopped by routers).',
              '`Multicast` (`224.0.0.0/4`) sends one stream only to subscribed receivers (IPTV, OSPF `224.0.0.5`). `Anycast` advertises one IP from many global PoPs and routes you to the closest one!',
            ],
            keyIdea:
              'Routers block Layer 2/3 broadcasts so one noisy LAN cannot flood the Internet — that is why routers define Broadcast Domain boundaries.',
            metrics: [
              { label: 'UNICAST', value: '1 → 1' },
              { label: 'BROADCAST', value: '1 → All LAN', tone: 'amber' },
              { label: 'MULTICAST', value: '1 → Group', tone: 'violet' },
              { label: 'ANYCAST', value: '1 → Nearest', tone: 'green' },
              { label: 'IPV6 BCAST', value: 'None (Mcast)' },
            ],
            nodes: [
              { id: 'src', label: 'Sender', sublabel: '10.0.1.5', kind: 'laptop', x: 155, y: 215, highlight: 'green' },
              { id: 'sw', label: 'Switch', sublabel: 'Replicates Bcast', kind: 'switch', x: 385, y: 215 },
              { id: 'h1', label: 'Host A', sublabel: 'Subscribed', kind: 'server', x: 645, y: 110, highlight: 'violet' },
              { id: 'h2', label: 'Host B', sublabel: 'Subscribed', kind: 'server', x: 645, y: 215, highlight: 'violet' },
              { id: 'h3', label: 'Host C', sublabel: 'Not in group', kind: 'server', x: 645, y: 320, dimmed: true },
            ],
            links: [
              { from: 'src', to: 'sw' },
              { from: 'sw', to: 'h1', color: 'violet' },
              { from: 'sw', to: 'h2', color: 'violet' },
              { from: 'sw', to: 'h3', dashed: true },
            ],
            flows: [
              { from: 'src', to: 'h1', label: '224.0.0.5', kind: 'broadcast', delaySec: 0 },
              { from: 'src', to: 'h2', label: '224.0.0.5', kind: 'broadcast', delaySec: 0.4 },
            ],
          },
        ],
        quiz: [
          {
            id: 'tc-q1',
            prompt: 'How does 1.1.1.1 route users in Tokyo to a Tokyo server and users in London to a London server using the exact same IP?',
            options: ['Broadcast', 'Anycast', 'CSMA/CD', 'APIPA'],
            correctIndex: 1,
            explanation: 'Anycast advertises the same IP prefix from multiple global locations via BGP, so routing tables forward each client to the topologically closest node.',
          },
        ],
      },
    ],
  },
  {
    id: 'm01-models',
    number: '01',
    title: 'Network Models',
    folderColor: '#7c63d0',
    lessons: [
      {
        id: 'osi-tcpip-model',
        moduleId: 'm01-models',
        title: 'OSI & TCP/IP Models',
        subtitle: 'Click every layer of the 7-layer OSI stack to inspect protocols, PDUs, devices, and headers.',
        durationMin: 12,
        difficulty: 'Beginner',
        prerequisites: ['How a Packet Travels'],
        objectives: [
          'Map all 7 OSI layers to their responsibilities, PDUs, and hardware devices',
          'Align the 7-layer OSI reference model with the 4-layer TCP/IP Internet suite',
          'Use layer boundaries to isolate faults during troubleshooting',
        ],
        realWorldApplication:
          'When engineers say "this is a Layer 2 problem" or "we need a Layer 7 load balancer," they are using the OSI model as a shared coordinate system.',
        references: ['ISO/IEC 7498-1 (OSI)', 'RFC 1122 (TCP/IP Requirements)'],
        steps: [
          {
            id: 'osi1',
            shortTitle: 'Explore Stack',
            tag: 'LAB',
            heading: 'Interactive 7-Layer OSI & TCP/IP Inspector',
            paragraphs: [
              'Click any layer in the interactive diagram on the left to inspect its Protocol Data Unit (`PDU`), protocols, hardware devices, header fields, and real-world role.',
              'The `OSI Model` splits communication into 7 clean conceptual layers, while the practical `TCP/IP Model` merges Layers 5–7 into Application and Layers 1–2 into Network Access.',
            ],
            keyIdea:
              'Each layer only talks logically to its peer layer on the remote machine, while relying physically on the layer immediately below it.',
            stageMode: 'osi-stack',
            activeOsiLayer: 7,
            metrics: [
              { label: 'OSI LAYERS', value: '7' },
              { label: 'TCP/IP LAYERS', value: '4' },
              { label: 'L4 PDU', value: 'Segment' },
              { label: 'L3 PDU', value: 'Packet' },
              { label: 'L2 PDU', value: 'Frame' },
            ],
          },
          {
            id: 'osi2',
            shortTitle: 'L1–L3 Core',
            tag: 'CONCEPT',
            heading: 'Physical bits, Data Link frames, and Network packets',
            paragraphs: [
              '`Layer 1 (Physical)` transmits raw electrical pulses, radio waves, or fiber light (`Bits`). `Layer 2 (Data Link)` frames those bits with 48-bit `MAC` addresses and CRC error detection for a single LAN hop.',
              '`Layer 3 (Network)` adds logical `IP` addresses so routers can forward `Packets` across many independent networks from end to end.',
            ],
            stageMode: 'osi-stack',
            activeOsiLayer: 3,
            metrics: [
              { label: 'LAYER 1', value: 'Bits (Cable/RF)' },
              { label: 'LAYER 2', value: 'Frames (Switch)' },
              { label: 'LAYER 3', value: 'Packets (Router)' },
              { label: 'L2 ADDR', value: '48-bit MAC' },
              { label: 'L3 ADDR', value: '32/128-bit IP' },
            ],
          },
          {
            id: 'osi3',
            shortTitle: 'L4–L7 Apps',
            tag: 'PROTOCOL',
            heading: 'Transport ports through Application payloads',
            paragraphs: [
              '`Layer 4 (Transport)` introduces `Port Numbers` (0–65535) so one IP address can simultaneously run SSH, HTTPS, and DNS. `TCP` guarantees reliability; `UDP` prioritizes speed.',
              '`Layers 5–7` manage sessions, TLS encryption/encoding (`Presentation`), and user-facing protocols like HTTP, DNS, and SMTP (`Application`).',
            ],
            stageMode: 'osi-stack',
            activeOsiLayer: 4,
            metrics: [
              { label: 'LAYER 4', value: 'TCP / UDP' },
              { label: 'LAYER 5', value: 'Sessions' },
              { label: 'LAYER 6', value: 'TLS / UTF-8' },
              { label: 'LAYER 7', value: 'HTTP / DNS' },
              { label: 'SOCKET', value: 'IP : Port' },
            ],
          },
        ],
        quiz: [
          {
            id: 'osi-q1',
            prompt: 'Which PDU name corresponds to OSI Layer 2 (Data Link)?',
            options: ['Segment', 'Packet', 'Frame', 'Datagram'],
            correctIndex: 2,
            explanation: 'Layer 4 produces Segments/Datagrams, Layer 3 produces Packets, Layer 2 wraps them into Frames, and Layer 1 transmits Bits.',
          },
          {
            id: 'osi-q2',
            prompt: 'How do OSI Layers 5, 6, and 7 map onto the 4-layer TCP/IP model?',
            options: [
              'They merge into the TCP/IP Application layer',
              'They merge into the TCP/IP Internet layer',
              'They are discarded in modern networks',
              'They become the Network Access layer',
            ],
            correctIndex: 0,
            explanation: 'In the TCP/IP suite (RFC 1122), Session, Presentation, and Application functions are handled together in the Application layer.',
          },
        ],
      },
      {
        id: 'encapsulation-decapsulation',
        moduleId: 'm01-models',
        title: 'Encapsulation & Decapsulation',
        subtitle: 'Watch headers wrap around application data on send and peel off layer by layer on arrival.',
        durationMin: 9,
        difficulty: 'Beginner',
        prerequisites: ['OSI & TCP/IP Models'],
        objectives: [
          'Trace top-down encapsulation from L7 Data to L1 Bits',
          'See how L2 MAC headers are rewritten at every router hop while L3 IP stays intact',
          'Trace bottom-up decapsulation on the receiving server',
        ],
        realWorldApplication:
          'Packet sniffers like Wireshark display captured frames literally as nested encapsulation layers: Ethernet II → IPv4 → TCP → TLS → HTTP.',
        references: ['RFC 1122', 'IEEE 802.3'],
        steps: [
          {
            id: 'enc1',
            shortTitle: 'Wrap Headers',
            tag: 'CONCEPT',
            heading: 'Sender wraps headers down the stack (L7 → L1)',
            paragraphs: [
              'When your app sends `GET /api`, `Layer 4` prepends a 20-byte `TCP Header` (ports + sequence number) creating a `Segment`.',
              '`Layer 3` prepends a 20-byte `IP Header` (Src/Dst IP) creating a `Packet`. `Layer 2` adds a 14-byte `Ethernet Header` + 4-byte `FCS` trailer creating a `Frame` ready for the wire.',
            ],
            keyIdea:
              'Encapsulation works like nested envelopes: each layer adds only the metadata needed by its counterpart at the other end.',
            metrics: [
              { label: 'L7 DATA', value: '120 B' },
              { label: '+ L4 TCP', value: '+20 B' },
              { label: '+ L3 IPV4', value: '+20 B' },
              { label: '+ L2 ETH', value: '+18 B' },
              { label: 'WIRE SIZE', value: '178 B', tone: 'green' },
            ],
            nodes: [
              { id: 'app', label: 'L7 Data', sublabel: 'GET /api', kind: 'laptop', x: 130, y: 215, highlight: 'violet' },
              { id: 'l4', label: 'L4 Segment', sublabel: '+ TCP Ports', kind: 'server', x: 310, y: 215, highlight: 'blue' },
              { id: 'l3', label: 'L3 Packet', sublabel: '+ Src/Dst IP', kind: 'router', x: 490, y: 215, highlight: 'amber' },
              { id: 'l2', label: 'L2 Frame', sublabel: '+ MAC & FCS', kind: 'switch', x: 670, y: 215, highlight: 'green' },
            ],
            links: [
              { from: 'app', to: 'l4' },
              { from: 'l4', to: 'l3' },
              { from: 'l3', to: 'l2' },
            ],
            flows: [
              { from: 'app', to: 'l4', label: '+TCP', kind: 'request', delaySec: 0 },
              { from: 'l4', to: 'l3', label: '+IP', kind: 'request', delaySec: 0.6 },
              { from: 'l3', to: 'l2', label: '+Eth/FCS', kind: 'handshake', delaySec: 1.2 },
            ],
            inspectPacket: [
              { layer: 'L2 Eth', name: 'Outer Frame', value: '[DstMAC | SrcMAC | 0x0800 | ... | FCS]', notes: 'Stripped and rebuilt at every Layer 3 hop.' },
              { layer: 'L3 IP', name: 'Middle Packet', value: '[192.168.1.10 → 10.0.2.10 | Proto=6 | TTL=64]', notes: 'End-to-end logical addressing.' },
              { layer: 'L4 TCP', name: 'Inner Segment', value: '[51420 → 443 | Seq=1 | PSH,ACK | Data]', notes: 'Delivered to exact server socket.' },
            ],
          },
          {
            id: 'enc2',
            shortTitle: 'Router Hop',
            tag: 'TECHNIQUE',
            heading: 'Routers strip L2, inspect L3, and re-encapsulate L2',
            paragraphs: [
              'At an intermediate router, the NIC strips the incoming Ethernet header (`Decapsulation to L3`), checks the destination IP against its routing table, and decrements `TTL` by 1.',
              'The router then wraps the exact same IP packet inside a brand-new `Layer 2 Frame` addressed to the next hop’s MAC address. L3 IP addresses stay end-to-end; L2 MAC addresses change every hop!',
            ],
            misconception:
              'Routers do NOT change your destination IP address (unless performing NAT). They rewrite the Layer 2 Source and Destination MAC addresses at every single hop.',
            metrics: [
              { label: 'L3 IP', value: 'Unchanged', tone: 'green' },
              { label: 'L3 TTL', value: '64 → 63', tone: 'amber' },
              { label: 'L2 SRC MAC', value: 'Rewritten!', tone: 'violet' },
              { label: 'L2 DST MAC', value: 'Next Hop', tone: 'violet' },
              { label: 'L4 PAYLOAD', value: 'Untouched' },
            ],
            nodes: [
              { id: 'pc', label: 'Client', sublabel: 'MAC AA:01', kind: 'laptop', x: 145, y: 245 },
              { id: 'rtr', label: 'Router R1', sublabel: 'Strip L2 → Rewrite L2', badge: 'TTL - 1', kind: 'router', x: 400, y: 205, highlight: 'amber' },
              { id: 'srv', label: 'Server', sublabel: 'MAC DE:10', kind: 'server', x: 655, y: 165, highlight: 'green' },
            ],
            links: [
              { from: 'pc', to: 'rtr', label: 'MAC AA:01 → R1' },
              { from: 'rtr', to: 'srv', label: 'MAC R1 → DE:10', color: 'green' },
            ],
            flows: [
              { from: 'pc', to: 'rtr', label: 'Eth(AA→R1)', kind: 'request', delaySec: 0 },
              { from: 'rtr', to: 'srv', label: 'Eth(R1→DE)', kind: 'response', delaySec: 1.0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'enc-q1',
            prompt: 'When a standard router forwards a packet from LAN A to LAN B, which header fields are rewritten?',
            options: [
              'Layer 2 Source/Destination MAC addresses and Layer 3 TTL/Checksum',
              'TCP Source and Destination Port numbers',
              'HTTP Host header',
              'Nothing — routers forward raw bits unchanged',
            ],
            correctIndex: 0,
            explanation: 'Routers terminate Layer 2 on ingress, decrement IP TTL (recomputing the IP header checksum), and build a brand-new Layer 2 frame for the egress link.',
          },
        ],
      },
      {
        id: 'mac-ip-ports-sockets',
        moduleId: 'm01-models',
        title: 'MAC, IP, Ports & Sockets',
        subtitle: 'Why networking needs three distinct address types working together.',
        durationMin: 8,
        difficulty: 'Beginner',
        prerequisites: ['OSI & TCP/IP Models'],
        objectives: [
          'Explain why MAC addresses are flat (local) while IP addresses are hierarchical (routable)',
          'Distinguish well-known (0–1023), registered (1024–49151), and ephemeral (49152–65535) ports',
          'Define a 5-tuple TCP socket uniquely identifying concurrent connections',
        ],
        realWorldApplication:
          'A single web server IP (`93.184.216.34:443`) serves 50,000 simultaneous browser tabs because each client uses a unique `(Src IP, Src Port)` pair in its 5-tuple socket.',
        references: ['IANA Service Name and Port Registry', 'IEEE EUI-48'],
        steps: [
          {
            id: 'mip1',
            shortTitle: '3 Addresses',
            tag: 'CONCEPT',
            heading: 'MAC finds the NIC, IP finds the host, Port finds the app',
            paragraphs: [
              'Think of shipping a parcel to a colleague in an office tower: `IP Address` is the street address (hierarchical, routable across cities), `MAC Address` is the delivery truck handoff at the local dock, and `Port Number` is the apartment/suite number inside the building.',
              'Combining an IP address and a port (`192.168.1.10:51420`) creates a `Socket` endpoint. A full TCP connection is uniquely identified by its 5-tuple: `(Protocol, Src IP, Src Port, Dst IP, Dst Port)`.',
            ],
            keyIdea:
              'Two tabs open to the same HTTPS server share the same Destination IP and Destination Port (443), but your OS assigns each tab a distinct Ephemeral Source Port.',
            metrics: [
              { label: 'L2 MAC', value: '48 bits (Hex)' },
              { label: 'L3 IPV4', value: '32 bits' },
              { label: 'L4 PORT', value: '16 bits (65k)' },
              { label: 'HTTPS PORT', value: 'TCP 443', tone: 'green' },
              { label: 'EPHEMERAL', value: '49152–65535' },
            ],
            nodes: [
              { id: 't1', label: 'Browser Tab 1', sublabel: '192.168.1.10:51420', kind: 'laptop', x: 155, y: 145, highlight: 'green' },
              { id: 't2', label: 'Browser Tab 2', sublabel: '192.168.1.10:51421', kind: 'laptop', x: 155, y: 295, highlight: 'blue' },
              { id: 'srv', label: 'Web Server', sublabel: '93.184.216.34:443', badge: '2 Distinct Sockets', kind: 'server', x: 615, y: 215, highlight: 'violet' },
            ],
            links: [
              { from: 't1', to: 'srv', label: ':51420 → :443', color: 'green' },
              { from: 't2', to: 'srv', label: ':51421 → :443', color: 'blue' },
            ],
            flows: [
              { from: 't1', to: 'srv', label: 'Socket #1', kind: 'request', delaySec: 0 },
              { from: 't2', to: 'srv', label: 'Socket #2', kind: 'handshake', delaySec: 0.7 },
            ],
          },
        ],
        quiz: [
          {
            id: 'mip-q1',
            prompt: 'How does your OS demultiplex replies when two browser tabs connect to the same HTTPS server (port 443)?',
            options: [
              'By assigning a different MAC address to each tab',
              'By assigning a unique ephemeral source port to each tab’s socket',
              'By using a different IPv4 subnet mask per tab',
              'By alternating TCP and UDP',
            ],
            correctIndex: 1,
            explanation: 'Each outbound connection gets its own ephemeral source port (e.g., 51420 vs 51421), creating two distinct 5-tuple sockets.',
          },
        ],
      },
    ],
  },
  {
    id: 'm02-switching',
    number: '02',
    title: 'Ethernet & Switching',
    folderColor: '#e8834d',
    lessons: [
      {
        id: 'ethernet-switch-learning',
        moduleId: 'm02-switching',
        title: 'Ethernet & Switch MAC Learning',
        subtitle: 'Experiment with a live Layer 2 switch: watch CAM table learning, flooding, and unicast forwarding.',
        durationMin: 11,
        difficulty: 'Beginner',
        prerequisites: ['MAC, IP, Ports & Sockets'],
        objectives: [
          'Inspect Ethernet II frame structure (MACs, EtherType, Payload, FCS)',
          'Observe how switches learn source MACs into their CAM table',
          'Distinguish collision domains (per switch port) from broadcast domains (per VLAN)',
          'Explain why full-duplex switching made CSMA/CD obsolete',
        ],
        realWorldApplication:
          'Enterprise switches forward millions of frames per second in hardware ASICs using Content Addressable Memory (CAM) tables learned automatically from traffic.',
        references: ['IEEE 802.3', 'IEEE 802.1D'],
        steps: [
          {
            id: 'sw1',
            shortTitle: 'Interactive Switch',
            tag: 'LAB',
            heading: 'Send frames and watch the MAC address table build itself',
            paragraphs: [
              'Use the interactive switch console on the stage to send Ethernet frames between `PC-A`, `PC-B`, `PC-C`, and `Server`.',
              'On the first frame, the switch does not yet know where the destination lives, so it learns the **Source MAC** on the ingress port and **floods** the frame out all other ports. Once learned, subsequent frames go strictly unicast!',
            ],
            keyIdea:
              'Switches learn from SOURCE MAC addresses and make forwarding decisions based on DESTINATION MAC addresses.',
            stageMode: 'switch-sim',
            metrics: [
              { label: 'LAYER', value: 'L2 Ethernet' },
              { label: 'DUPLEX', value: 'Full-Duplex', tone: 'green' },
              { label: 'COLLISIONS', value: '0 (Isolated)' },
              { label: 'BCAST DOMAIN', value: '1 (VLAN 1)' },
              { label: 'TABLE AGING', value: '300 sec' },
            ],
          },
          {
            id: 'sw2',
            shortTitle: 'Domains & Duplex',
            tag: 'CONCEPT',
            heading: 'Collision domains vs Broadcast domains',
            paragraphs: [
              'Legacy Ethernet hubs shared one wire across all ports, forming a single `Collision Domain` that required half-duplex `CSMA/CD` (listen before talk, jam on collision).',
              'Modern switches dedicate an independent full-duplex collision domain to every single port (simultaneous TX/RX, zero collisions). However, all ports in the same VLAN still share one `Broadcast Domain`.',
            ],
            metrics: [
              { label: 'HUB COLLISION', value: '1 Shared (Bad)', tone: 'coral' },
              { label: 'SW COLLISION', value: '1 Per Port', tone: 'green' },
              { label: 'CSMA/CD', value: 'Half-Duplex Only' },
              { label: 'FULL-DUPLEX', value: 'TX + RX Together', tone: 'green' },
              { label: 'BCAST STOPPER', value: 'Router / VLAN' },
            ],
            nodes: [
              { id: 'p1', label: 'Port 1', sublabel: 'Full-Duplex', kind: 'laptop', x: 145, y: 145 },
              { id: 'p2', label: 'Port 2', sublabel: 'Full-Duplex', kind: 'laptop', x: 145, y: 295 },
              { id: 'sw', label: 'Switch ASIC', sublabel: '4 Collision Domains', kind: 'switch', x: 405, y: 215, highlight: 'green' },
              { id: 'p3', label: 'Port 3', sublabel: 'Same Bcast Domain', kind: 'server', x: 660, y: 215 },
            ],
            links: [
              { from: 'p1', to: 'sw', label: 'Isolated Coll.' },
              { from: 'p2', to: 'sw', label: 'Isolated Coll.' },
              { from: 'sw', to: 'p3', label: '1 Gbps FD', color: 'green' },
            ],
            flows: [
              { from: 'p1', to: 'p3', label: 'Unicast', kind: 'request', delaySec: 0 },
              { from: 'p3', to: 'p1', label: 'Simultaneous RX', kind: 'response', delaySec: 0.4 },
            ],
          },
        ],
        quiz: [
          {
            id: 'sw-q1',
            prompt: 'What does an Ethernet switch do when it receives a unicast frame whose Destination MAC is not yet in its CAM table?',
            options: [
              'Drops the frame silently',
              'Sends an ICMP Unreachable message',
              'Floods the frame out all other ports in the same VLAN',
              'Forwards it only to the default gateway',
            ],
            correctIndex: 2,
            explanation: 'Unknown unicast frames are flooded out every port in the ingress VLAN except the port they arrived on.',
          },
        ],
      },
      {
        id: 'vlans-8021q',
        moduleId: 'm02-switching',
        title: 'VLANs & IEEE 802.1Q Trunking',
        subtitle: 'Carve one physical switch into isolated virtual broadcast domains and route between them.',
        durationMin: 10,
        difficulty: 'Intermediate',
        prerequisites: ['Ethernet & Switch MAC Learning'],
        objectives: [
          'Segment broadcast domains logically using VLAN IDs (1–4094)',
          'Configure Access ports (untagged endpoints) vs 802.1Q Trunk ports (tagged switch uplinks)',
          'Route traffic between VLANs using Router-on-a-Stick or Layer 3 SVI switches',
        ],
        realWorldApplication:
          'Hospitals and corporate offices isolate Guest Wi-Fi, VoIP phones, IoT cameras, and Finance workstations into separate VLANs on the exact same physical switch hardware.',
        references: ['IEEE 802.1Q'],
        steps: [
          {
            id: 'vl1',
            shortTitle: 'Access & Trunk',
            tag: 'PROTOCOL',
            heading: 'Tagging frames with a 4-byte IEEE 802.1Q header',
            paragraphs: [
              'An `Access Port` connects an end device (laptop/printer) to a single VLAN using normal untagged Ethernet frames — the laptop never even knows it is on VLAN 10.',
              'A `Trunk Port` links switches (or a switch to a router) and inserts a 4-byte `802.1Q Tag` (`TPID 0x8100` + `12-bit VID`) so VLAN 10 and VLAN 20 frames safely share one fiber cable without mixing.',
            ],
            keyIdea:
              'Hosts in VLAN 10 and VLAN 20 cannot talk directly at Layer 2 even if plugged side-by-side into the same switch — they MUST pass through a Layer 3 router.',
            metrics: [
              { label: 'TAG SIZE', value: '4 Bytes' },
              { label: 'ETHERTYPE', value: '0x8100', tone: 'violet' },
              { label: 'MAX VLANS', value: '4,094' },
              { label: 'VLAN 10', value: 'Engineering', tone: 'green' },
              { label: 'VLAN 20', value: 'Finance', tone: 'amber' },
            ],
            nodes: [
              { id: 'e1', label: 'Eng PC', sublabel: 'Access VLAN 10', kind: 'laptop', x: 120, y: 130, highlight: 'green' },
              { id: 'f1', label: 'Fin PC', sublabel: 'Access VLAN 20', kind: 'laptop', x: 120, y: 300, highlight: 'amber' },
              { id: 'sw1', label: 'Switch A', sublabel: 'Adds 802.1Q Tag', kind: 'switch', x: 325, y: 215 },
              { id: 'sw2', label: 'Switch B', sublabel: 'Strips Tag on Egress', kind: 'switch', x: 540, y: 215 },
              { id: 'srv', label: 'Eng Server', sublabel: 'VLAN 10', kind: 'server', x: 705, y: 140, highlight: 'green' },
            ],
            links: [
              { from: 'e1', to: 'sw1', label: 'Untagged', color: 'green' },
              { from: 'f1', to: 'sw1', label: 'Untagged', color: 'amber' },
              { from: 'sw1', to: 'sw2', label: '802.1Q Trunk', color: 'violet' },
              { from: 'sw2', to: 'srv', label: 'Untagged', color: 'green' },
            ],
            flows: [
              { from: 'e1', to: 'sw1', label: 'Frame', kind: 'request', delaySec: 0 },
              { from: 'sw1', to: 'sw2', label: '[VID=10] Frame', kind: 'handshake', delaySec: 0.7 },
              { from: 'sw2', to: 'srv', label: 'Frame', kind: 'response', delaySec: 1.4 },
            ],
          },
          {
            id: 'vl2',
            shortTitle: 'Inter-VLAN',
            tag: 'TECHNIQUE',
            heading: 'Inter-VLAN routing via Router-on-a-Stick or L3 SVI',
            paragraphs: [
              'To let Engineering (`10.0.10.0/24`, VLAN 10) reach Finance (`10.0.20.0/24`, VLAN 20) under firewall policy, the switch trunks both VLANs up to a router with subinterfaces (`Gi0/0.10` and `Gi0/0.20`).',
              'In large campuses, Layer 3 switches perform this routing at wire speed internally using Switch Virtual Interfaces (`SVI`) without leaving the chassis.',
            ],
            metrics: [
              { label: 'VLAN 10 GW', value: '10.0.10.1' },
              { label: 'VLAN 20 GW', value: '10.0.20.1' },
              { label: 'LINK TYPE', value: '802.1Q Trunk' },
              { label: 'ROUTING', value: 'L3 Subif / SVI', tone: 'green' },
              { label: 'ISOLATION', value: 'ACL Enforced' },
            ],
            nodes: [
              { id: 'e1', label: 'Eng PC', sublabel: '10.0.10.11 (V10)', kind: 'laptop', x: 150, y: 150, highlight: 'green' },
              { id: 'f1', label: 'Fin PC', sublabel: '10.0.20.25 (V20)', kind: 'laptop', x: 150, y: 300, highlight: 'amber' },
              { id: 'sw', label: 'Access Switch', sublabel: 'Isolates L2', kind: 'switch', x: 400, y: 220 },
              { id: 'rtr', label: 'Router-on-a-Stick', sublabel: 'Gi0/0.10 & .20', badge: 'L3 Routing', kind: 'router', x: 645, y: 220, highlight: 'violet' },
            ],
            links: [
              { from: 'e1', to: 'sw', color: 'green' },
              { from: 'f1', to: 'sw', color: 'amber' },
              { from: 'sw', to: 'rtr', label: 'Trunk V10,V20', color: 'violet' },
            ],
            flows: [
              { from: 'e1', to: 'rtr', label: 'VID 10 → GW', kind: 'request', delaySec: 0 },
              { from: 'rtr', to: 'f1', label: 'Routed → VID 20', kind: 'response', delaySec: 1.0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'vl-q1',
            prompt: 'Which IEEE standard inserts a 4-byte VLAN identifier tag into Ethernet frames crossing a trunk link?',
            options: ['IEEE 802.11ax', 'IEEE 802.1Q', 'IEEE 802.3af', 'RFC 1918'],
            correctIndex: 1,
            explanation: 'IEEE 802.1Q defines the 4-byte VLAN tag (TPID 0x8100 + 12-bit VLAN ID) carried across trunk links.',
          },
        ],
      },
      {
        id: 'stp-and-lacp',
        moduleId: 'm02-switching',
        title: 'Spanning Tree (STP) & LACP',
        subtitle: 'Prevent Layer 2 broadcast storms while bonding redundant uplinks for double bandwidth.',
        durationMin: 9,
        difficulty: 'Intermediate',
        prerequisites: ['VLANs & IEEE 802.1Q Trunking'],
        objectives: [
          'Understand why redundant switch loops trigger catastrophic broadcast storms',
          'Trace STP/RSTP Root Bridge election and Blocking port selection via BPDUs',
          'Use LACP (802.3ad) Link Aggregation to turn parallel cables into one logical loop-free trunk',
        ],
        realWorldApplication:
          'Every resilient server rack bonds two 10G/25G cables via LACP so a failed cable drops neither traffic nor bandwidth below 50%, without waiting for STP reconvergence.',
        references: ['IEEE 802.1w (RSTP)', 'IEEE 802.1AX / 802.3ad (LACP)'],
        steps: [
          {
            id: 'stp1',
            shortTitle: 'Loop Storm',
            tag: 'PROBLEM',
            heading: 'Why Ethernet loops destroy a LAN in seconds',
            paragraphs: [
              'Ethernet headers have **no TTL field** (unlike IPv4). If three switches are wired in a triangle for redundancy, a single ARP broadcast circulates endlessly, doubling every lap until CPU and links hit 100%.',
              '`Spanning Tree Protocol (RSTP 802.1w)` elects a `Root Bridge` (lowest Bridge ID = Priority + MAC) using `BPDU` frames and places one redundant link into `Blocking/Discarding` state to guarantee a loop-free tree.',
            ],
            keyIdea:
              'If an active uplink fails, RSTP transitions the blocked backup port to Forwarding in under 1 second.',
            metrics: [
              { label: 'PROTOCOL', value: 'RSTP 802.1w' },
              { label: 'ROOT BRIDGE', value: 'SW-Core (Pri 4096)', tone: 'green' },
              { label: 'BLOCKED PORT', value: 'SW-B ↔ SW-C', tone: 'coral' },
              { label: 'CONVERGENCE', value: '< 1 sec' },
              { label: 'LOOP RISK', value: 'Eliminated', tone: 'green' },
            ],
            nodes: [
              { id: 'root', label: 'SW-Core', sublabel: 'Root Bridge (4096)', badge: 'ROOT', kind: 'switch', x: 400, y: 110, highlight: 'green' },
              { id: 'swb', label: 'SW-Floor1', sublabel: 'Root Port ↑', kind: 'switch', x: 205, y: 290 },
              { id: 'swc', label: 'SW-Floor2', sublabel: 'Alt Port Blocked', kind: 'switch', x: 595, y: 290, highlight: 'amber' },
            ],
            links: [
              { from: 'root', to: 'swb', label: 'Forwarding', color: 'green' },
              { from: 'root', to: 'swc', label: 'Forwarding', color: 'green' },
              { from: 'swb', to: 'swc', label: 'BLOCKED (No Loop)', color: 'coral', dashed: true },
            ],
            flows: [
              { from: 'root', to: 'swb', label: 'BPDU', kind: 'handshake', delaySec: 0 },
              { from: 'root', to: 'swc', label: 'BPDU', kind: 'handshake', delaySec: 0.4 },
            ],
          },
          {
            id: 'stp2',
            shortTitle: 'LACP Bundle',
            tag: 'TECHNIQUE',
            heading: 'Link Aggregation (LACP) uses ALL redundant cables actively',
            paragraphs: [
              'STP leaves backup links sitting idle. `LACP (IEEE 802.3ad / 802.1AX)` negotiates with the neighbor switch to bundle 2–8 physical ports into a single logical `Port-Channel` interface.',
              'STP sees the bundle as **one logical wire**, so both 10 Gbps links forward traffic simultaneously via L2/L3/L4 flow hashing — giving 20 Gbps aggregate capacity plus instant failover.',
            ],
            metrics: [
              { label: 'PROTOCOL', value: 'LACP 802.1AX' },
              { label: 'PHYSICAL', value: '2 × 10 Gbps' },
              { label: 'LOGICAL VIEW', value: '1 Port-Channel', tone: 'green' },
              { label: 'AGGREGATE', value: '20 Gbps', tone: 'green' },
              { label: 'STP BLOCKING', value: 'None' },
            ],
            nodes: [
              { id: 's1', label: 'Core Switch', sublabel: 'Po1 (Active)', kind: 'switch', x: 220, y: 215, highlight: 'green' },
              { id: 's2', label: 'Dist Switch', sublabel: 'Po1 (Active)', kind: 'switch', x: 580, y: 215, highlight: 'green' },
            ],
            links: [
              { from: 's1', to: 's2', label: 'LACP Bundle (2×10G = 20G)', color: 'green' },
            ],
            flows: [
              { from: 's1', to: 's2', label: 'Flow Hash A', kind: 'request', delaySec: 0 },
              { from: 's2', to: 's1', label: 'Flow Hash B', kind: 'response', delaySec: 0.6 },
            ],
          },
        ],
        quiz: [
          {
            id: 'stp-q1',
            prompt: 'Why can a Layer 2 switching loop saturate a network permanently unlike a Layer 3 routing loop?',
            options: [
              'Switches have slower CPUs than routers',
              'Ethernet frames have no TTL field to expire circulating broadcasts',
              'Switches always run half-duplex',
              'Ethernet frames are encrypted',
            ],
            correctIndex: 1,
            explanation: 'IPv4 packets carry a TTL (and IPv6 carries Hop Limit) that drops looping packets at 0; Layer 2 Ethernet frames have no TTL, so broadcast storms spiral indefinitely without STP.',
          },
        ],
      },
    ],
  },
  {
    id: 'm03-ip-subnetting',
    number: '03',
    title: 'IP & Subnetting',
    folderColor: '#2f86ce',
    lessons: [
      {
        id: 'ipv4-cidr-binary',
        moduleId: 'm03-ip-subnetting',
        title: 'IPv4, Binary & CIDR Notation',
        subtitle: 'Demystify 32-bit addresses, subnet masks, RFC 1918 private blocks, loopback, and APIPA.',
        durationMin: 12,
        difficulty: 'Beginner',
        prerequisites: ['MAC, IP, Ports & Sockets'],
        objectives: [
          'Split any IPv4 address into Network and Host bits using a CIDR prefix (/0–/32)',
          'Compute Network ID, Broadcast address, and usable host counts (2^h − 2)',
          'Recognize RFC 1918 Private, Loopback (127.0.0.0/8), and APIPA (169.254.0.0/16) ranges',
        ],
        realWorldApplication:
          'Cloud VPC design, firewall rules, and campus LAN allocations all depend on sizing CIDR blocks cleanly without overlapping address ranges.',
        references: ['RFC 4632 (CIDR)', 'RFC 1918 (Private IPv4)', 'RFC 3927 (APIPA)'],
        steps: [
          {
            id: 'ip1',
            shortTitle: '32-Bit Split',
            tag: 'CONCEPT',
            heading: 'Every IPv4 address is just 32 bits split by a prefix',
            paragraphs: [
              'Dotted-decimal notation like `192.168.10.45/24` is a human shorthand for four 8-bit octets (`11000000.10101000.00001010.00101101`).',
              'The `/24` CIDR prefix means the first `24 bits` identify the **Network** (`192.168.10.0`) and the remaining `8 bits` identify **Hosts** (`2^8 − 2 = 254` usable hosts, reserving `.0` for Network ID and `.255` for Broadcast).',
            ],
            keyIdea:
              'Need to practice live? Open the Toolkit tab anytime for our interactive Subnetting & VLSM Calculator with bit-by-bit binary visualization.',
            metrics: [
              { label: 'PREFIX', value: '/24 (255.255.255.0)' },
              { label: 'NETWORK', value: '192.168.10.0', tone: 'violet' },
              { label: 'USABLE RANGE', value: '.1 – .254', tone: 'green' },
              { label: 'BROADCAST', value: '192.168.10.255', tone: 'amber' },
              { label: 'USABLE HOSTS', value: '254' },
            ],
            nodes: [
              { id: 'net', label: 'Network Portion', sublabel: 'First 24 Bits (192.168.10)', badge: 'Mask = 1s', kind: 'router', x: 245, y: 215, highlight: 'violet' },
              { id: 'host', label: 'Host Portion', sublabel: 'Last 8 Bits (.1 to .254)', badge: '254 Hosts', kind: 'laptop', x: 565, y: 215, highlight: 'green' },
            ],
            links: [
              { from: 'net', to: 'host', label: 'Bitwise AND separates Net | Host', color: 'violet' },
            ],
            flows: [
              { from: 'net', to: 'host', label: '/24 Boundary', kind: 'handshake', delaySec: 0 },
            ],
          },
          {
            id: 'ip2',
            shortTitle: 'Special Ranges',
            tag: 'PROTOCOL',
            heading: 'Private RFC 1918, Loopback, and APIPA',
            paragraphs: [
              'Because IPv4 only has 4.3 billion addresses, `RFC 1918` reserves three non-Internet-routable private blocks: `10.0.0.0/8`, `172.16.0.0/12`, and `192.168.0.0/16` (using NAT at the edge).',
              'Spot diagnostic clues immediately: `127.0.0.1` tests your own OS TCP/IP stack (`Loopback`), while `169.254.x.x` (`APIPA`) means a host tried DHCP and got **no reply**!',
            ],
            metrics: [
              { label: 'RFC 1918 A', value: '10.0.0.0/8' },
              { label: 'RFC 1918 B', value: '172.16.0.0/12' },
              { label: 'RFC 1918 C', value: '192.168.0.0/16' },
              { label: 'LOOPBACK', value: '127.0.0.0/8', tone: 'green' },
              { label: 'APIPA (NO DHCP)', value: '169.254.0.0/16', tone: 'coral' },
            ],
            nodes: [
              { id: 'priv', label: 'Private LAN', sublabel: '10.x / 172.16 / 192.168', kind: 'switch', x: 185, y: 220, highlight: 'green' },
              { id: 'nat', label: 'Edge NAT Router', sublabel: 'Private ↔ Public', kind: 'router', x: 420, y: 220, highlight: 'amber' },
              { id: 'pub', label: 'Public Internet', sublabel: 'Globally Unique IPs', kind: 'cloud', x: 650, y: 220, highlight: 'blue' },
            ],
            links: [
              { from: 'priv', to: 'nat', label: 'RFC 1918' },
              { from: 'nat', to: 'pub', label: 'Public IPv4', color: 'green' },
            ],
            flows: [
              { from: 'priv', to: 'nat', label: '192.168.1.10', kind: 'request', delaySec: 0 },
              { from: 'nat', to: 'pub', label: '203.0.113.5', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'ip-q1',
            prompt: 'How many usable host IPv4 addresses exist in a /26 subnet (255.255.255.192)?',
            options: ['64', '62', '30', '126'],
            correctIndex: 1,
            explanation: 'A /26 leaves 32 − 26 = 6 host bits. 2^6 = 64 total addresses minus 2 (network and broadcast) = 62 usable hosts.',
          },
          {
            id: 'ip-q2',
            prompt: 'A user’s laptop shows IP address 169.254.42.19. What does this immediately indicate?',
            options: [
              'The laptop has a valid public IP',
              'The laptop failed to reach a DHCP server and self-assigned an APIPA link-local address',
              'The laptop is connected via VPN',
              'The router enabled IPv6',
            ],
            correctIndex: 1,
            explanation: '169.254.0.0/16 (RFC 3927 APIPA) is self-assigned when DHCP Discover receives no Offer.',
          },
        ],
      },
      {
        id: 'vlsm-supernetting',
        moduleId: 'm03-ip-subnetting',
        title: 'VLSM, FLSM & Supernetting',
        subtitle: 'Right-size subnets without wasting IPs, and summarize routes cleanly with CIDR aggregation.',
        durationMin: 10,
        difficulty: 'Intermediate',
        prerequisites: ['IPv4, Binary & CIDR Notation'],
        objectives: [
          'Contrast Fixed-Length Subnet Masking (FLSM) with Variable-Length Subnet Masking (VLSM)',
          'Allocate VLSM subnets largest-first to prevent overlapping ranges',
          'Summarize contiguous subnets into a single supernet route to shrink router tables',
        ],
        realWorldApplication:
          'Point-to-point router uplinks only need 2 IPs (`/30` or `/31` per RFC 3021); assigning them a `/24` would waste 252 IP addresses per link.',
        references: ['RFC 4632 (CIDR Aggregation)', 'RFC 3021 (/31 Point-to-Point)'],
        steps: [
          {
            id: 'vlsm1',
            shortTitle: 'VLSM Sizing',
            tag: 'TECHNIQUE',
            heading: 'Always allocate the largest subnet requirement first',
            paragraphs: [
              'Given `192.168.100.0/24` (256 IPs), suppose Engineering needs 100 hosts, Sales needs 50 hosts, and a router link needs 2 hosts.',
              'With `VLSM`, we sort largest-first: Engineering gets `/25` (`.0–.127`, 126 usable), Sales gets `/26` (`.128–.191`, 62 usable), and the WAN link gets `/30` (`.192–.195`, 2 usable) — leaving 60 IPs free for future growth!',
            ],
            keyIdea:
              'Every subnet block must start on an exact multiple of its block size (e.g., a /26 of size 64 can only start at .0, .64, .128, or .192).',
            metrics: [
              { label: 'PARENT BLOCK', value: '192.168.100.0/24' },
              { label: 'ENG (100)', value: '.0/25 (126)', tone: 'green' },
              { label: 'SALES (50)', value: '.128/26 (62)', tone: 'violet' },
              { label: 'WAN (2)', value: '.192/30 (2)', tone: 'amber' },
              { label: 'FREE SPACE', value: '60 IPs Saved' },
            ],
            nodes: [
              { id: 'p', label: '192.168.100.0/24', sublabel: '256 Total IPs', kind: 'router', x: 185, y: 215, highlight: 'amber' },
              { id: 's1', label: 'Engineering', sublabel: '.0/25 (126 hosts)', kind: 'switch', x: 560, y: 105, highlight: 'green' },
              { id: 's2', label: 'Sales', sublabel: '.128/26 (62 hosts)', kind: 'switch', x: 560, y: 215, highlight: 'violet' },
              { id: 's3', label: 'P2P Link', sublabel: '.192/30 (2 hosts)', kind: 'router', x: 560, y: 325, highlight: 'blue' },
            ],
            links: [
              { from: 'p', to: 's1', color: 'green' },
              { from: 'p', to: 's2', color: 'violet' },
              { from: 'p', to: 's3', color: 'blue' },
            ],
            flows: [
              { from: 'p', to: 's1', label: '128 IPs', kind: 'request', delaySec: 0 },
              { from: 'p', to: 's2', label: '64 IPs', kind: 'handshake', delaySec: 0.5 },
              { from: 'p', to: 's3', label: '4 IPs', kind: 'response', delaySec: 1.0 },
            ],
          },
          {
            id: 'vlsm2',
            shortTitle: 'Supernetting',
            tag: 'CONCEPT',
            heading: 'Route aggregation compresses four /24s into one /22',
            paragraphs: [
              '`Supernetting` (Route Summarization) is the inverse of subnetting: four contiguous networks `10.1.0.0/24`, `10.1.1.0/24`, `10.1.2.0/24`, and `10.1.3.0/24` share the first 22 bits.',
              'An edge router advertises a single `10.1.0.0/22` summary route upstream — shrinking BGP routing tables and shielding the core from local link flaps.',
            ],
            metrics: [
              { label: 'ROUTES BEFORE', value: '4 × /24' },
              { label: 'SUMMARY ROUTE', value: '10.1.0.0/22', tone: 'green' },
              { label: 'SHARED BITS', value: '22 Bits' },
              { label: 'TABLE SAVINGS', value: '75% Smaller', tone: 'green' },
              { label: 'STABILITY', value: 'Dampens Flaps' },
            ],
            nodes: [
              { id: 'b1', label: '10.1.0.0/24', sublabel: 'Floor 1', kind: 'switch', x: 145, y: 120 },
              { id: 'b2', label: '10.1.1–3.0/24', sublabel: 'Floors 2–4', kind: 'switch', x: 145, y: 300 },
              { id: 'agg', label: 'Area Border Rtr', sublabel: 'Summarizes → /22', kind: 'router', x: 410, y: 210, highlight: 'green' },
              { id: 'core', label: 'WAN Core', sublabel: '1 Entry: 10.1.0.0/22', kind: 'cloud', x: 660, y: 210, highlight: 'violet' },
            ],
            links: [
              { from: 'b1', to: 'agg' },
              { from: 'b2', to: 'agg' },
              { from: 'agg', to: 'core', label: '10.1.0.0/22', color: 'green' },
            ],
            flows: [
              { from: 'agg', to: 'core', label: 'Advertise /22', kind: 'handshake', delaySec: 0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'vlsm-q1',
            prompt: 'Which CIDR prefix is most efficient for a standard point-to-point link needing 2 usable host IPs (excluding RFC 3021 /31)?',
            options: ['/28', '/29', '/30', '/24'],
            correctIndex: 2,
            explanation: 'A /30 provides 2^2 = 4 addresses: 1 network ID, 2 usable router interface IPs, and 1 broadcast address.',
          },
        ],
      },
      {
        id: 'ipv6-slaac-dualstack',
        moduleId: 'm03-ip-subnetting',
        title: 'IPv6, SLAAC & Dual-Stack',
        subtitle: '128-bit addressing, RFC 5952 compression, link-local NDP, and stateless auto-configuration.',
        durationMin: 10,
        difficulty: 'Intermediate',
        prerequisites: ['IPv4, Binary & CIDR Notation'],
        objectives: [
          'Compress and expand 128-bit IPv6 hexadecimal addresses per RFC 5952',
          'Identify Global Unicast (2000::/3), Link-Local (fe80::/10), ULA (fc00::/7), and Multicast (ff00::/8)',
          'Trace SLAAC router advertisements (RS/RA), DHCPv6, and Dual-Stack coexistence',
        ],
        realWorldApplication:
          'Major mobile carriers (T-Mobile, Jio) and hyperscalers run IPv6-native networks internally because 3.4 × 10^38 addresses eliminate NAT bottlenecks.',
        references: ['RFC 8200 (IPv6)', 'RFC 4862 (SLAAC)', 'RFC 5952'],
        steps: [
          {
            id: 'v6-1',
            shortTitle: '128-Bit Syntax',
            tag: 'CONCEPT',
            heading: 'Eight 16-bit hextets and two compression rules',
            paragraphs: [
              'IPv6 uses 128 bits written as 8 colon-separated hex groups (`2001:0db8:0000:0000:0000:0000:0000:0042`). Two simple rules compress it: drop leading zeros inside each group, and replace the longest contiguous run of all-zero groups **once** with `::` → `2001:db8::42`.',
              'IPv6 eliminates broadcast completely (replacing it with targeted multicast) and gives every LAN a standard `/64` subnet prefix.',
            ],
            metrics: [
              { label: 'ADDRESS SIZE', value: '128 Bits' },
              { label: 'STANDARD LAN', value: '/64 Prefix', tone: 'green' },
              { label: 'GLOBAL', value: '2000::/3' },
              { label: 'LINK-LOCAL', value: 'fe80::/10', tone: 'violet' },
              { label: 'BROADCAST', value: 'Removed!' },
            ],
            nodes: [
              { id: 'h', label: 'IPv6 Host', sublabel: 'fe80::a1 (Link-Local)', badge: 'SLAAC Auto', kind: 'laptop', x: 185, y: 225, highlight: 'green' },
              { id: 'r', label: 'IPv6 Router', sublabel: '2001:db8:10::1/64', kind: 'router', x: 565, y: 195, highlight: 'violet' },
            ],
            links: [
              { from: 'h', to: 'r', label: 'ICMPv6 NDP (RS / RA)', color: 'violet' },
            ],
            flows: [
              { from: 'h', to: 'r', label: 'Router Solicitation (ff02::2)', kind: 'request', delaySec: 0 },
              { from: 'r', to: 'h', label: 'RA: Prefix 2001:db8:10::/64', kind: 'response', delaySec: 1.0 },
            ],
          },
          {
            id: 'v6-2',
            shortTitle: 'SLAAC & Dual-Stack',
            tag: 'PROTOCOL',
            heading: 'Auto-configuring without DHCP + Dual-Stack migration',
            paragraphs: [
              'With `SLAAC`, a joining host generates a Link-Local `fe80::` address, sends an ICMPv6 Router Solicitation, receives the `/64` network prefix from the router, and builds its own globally routable IPv6 address — zero DHCP server required (though `DHCPv6` can still supply DNS options).',
              'During transition, `Dual-Stack` interfaces run both IPv4 and IPv6 side by side; browsers use Happy Eyeballs (RFC 8305) to race both and pick whichever connects fastest.',
            ],
            metrics: [
              { label: 'SLAAC', value: 'Stateless Auto', tone: 'green' },
              { label: 'ARP REPLACED BY', value: 'ICMPv6 NDP' },
              { label: 'DUAL-STACK', value: 'IPv4 + IPv6', tone: 'green' },
              { label: 'HEADER', value: 'Fixed 40 Bytes' },
              { label: 'NAT NEEDED?', value: 'No (End-to-End)' },
            ],
            nodes: [
              { id: 'ds', label: 'Dual-Stack Host', sublabel: 'v4 + v6 Active', kind: 'laptop', x: 165, y: 215, highlight: 'green' },
              { id: 'v4', label: 'IPv4 Stack', sublabel: '192.168.1.10', kind: 'router', x: 485, y: 135 },
              { id: 'v6', label: 'IPv6 Stack', sublabel: '2001:db8::10', kind: 'router', x: 485, y: 295, highlight: 'violet' },
            ],
            links: [
              { from: 'ds', to: 'v4', label: 'A Record' },
              { from: 'ds', to: 'v6', label: 'AAAA Record (Preferred)', color: 'violet' },
            ],
            flows: [
              { from: 'ds', to: 'v6', label: 'Happy Eyeballs Wins', kind: 'handshake', delaySec: 0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'v6-q1',
            prompt: 'Which IPv6 prefix is automatically configured on every IPv6-enabled interface for local-link communication and NDP?',
            options: ['2001:db8::/32', 'fe80::/10', 'ff00::/8', '::1/128'],
            correctIndex: 1,
            explanation: 'fe80::/10 is the mandatory Link-Local prefix used by every IPv6 interface for Neighbor Discovery (NDP) and routing next-hops.',
          },
        ],
      },
    ],
  },
  {
    id: 'm04-routing',
    number: '04',
    title: 'Routing',
    folderColor: '#1d7066',
    lessons: [
      {
        id: 'routing-lpm',
        moduleId: 'm04-routing',
        title: 'Routing Tables & Longest Prefix Match',
        subtitle: 'How routers choose the winning next-hop using prefix specificity, AD, and metrics.',
        durationMin: 10,
        difficulty: 'Intermediate',
        prerequisites: ['VLSM, FLSM & Supernetting'],
        objectives: [
          'Apply the Longest Prefix Match (LPM) rule to resolve overlapping routes',
          'Distinguish Administrative Distance (trustworthiness) from Routing Metric (path cost)',
          'Configure static routes and default routes (0.0.0.0/0)',
        ],
        realWorldApplication:
          'Core routers hold over 950,000 IPv4 prefixes in hardware TCAM chips that execute Longest Prefix Match in a single clock cycle per packet.',
        references: ['RFC 1812 (IPv4 Router Requirements)'],
        steps: [
          {
            id: 'rt1',
            shortTitle: 'LPM Lookup',
            tag: 'TECHNIQUE',
            heading: 'Most specific prefix ALWAYS wins — regardless of metric',
            paragraphs: [
              'Suppose Router R1 receives a packet for `10.10.20.55` and its routing table has three matching entries: `0.0.0.0/0` (default), `10.10.0.0/16` (OSPF), and `10.10.20.0/24` (static).',
              'Routers ALWAYS pick the **Longest Prefix Match** (`/24` beats `/16`, which beats `/0`). Only if two routes advertise the **exact same prefix length** does the router compare `Administrative Distance` (Connected=0, Static=1, OSPF=110, RIP=120) and then `Metric`.',
            ],
            keyIdea:
              'Decision hierarchy: 1) Longest Prefix Length → 2) Lowest Administrative Distance (to install in RIB) → 3) Lowest Metric (within same protocol).',
            metrics: [
              { label: 'TARGET IP', value: '10.10.20.55' },
              { label: 'MATCH 1', value: '0.0.0.0/0 (0b)' },
              { label: 'MATCH 2', value: '10.10.0.0/16 (16b)' },
              { label: 'WINNER', value: '10.10.20.0/24', tone: 'green' },
              { label: 'STATIC AD', value: '1' },
            ],
            nodes: [
              { id: 'in', label: 'Ingress Packet', sublabel: 'Dst 10.10.20.55', kind: 'laptop', x: 135, y: 215 },
              { id: 'r1', label: 'Router R1', sublabel: 'LPM Lookup Engine', badge: '/24 Wins!', kind: 'router', x: 385, y: 215, highlight: 'amber' },
              { id: 'nh1', label: 'Branch A', sublabel: '10.10.20.0/24', kind: 'server', x: 655, y: 120, highlight: 'green' },
              { id: 'nh2', label: 'Summary Hop', sublabel: '10.10.0.0/16', kind: 'router', x: 655, y: 220, dimmed: true },
              { id: 'nh3', label: 'ISP Default', sublabel: '0.0.0.0/0', kind: 'cloud', x: 655, y: 320, dimmed: true },
            ],
            links: [
              { from: 'in', to: 'r1' },
              { from: 'r1', to: 'nh1', label: '/24 (Winner)', color: 'green' },
              { from: 'r1', to: 'nh2', dashed: true },
              { from: 'r1', to: 'nh3', dashed: true },
            ],
            flows: [
              { from: 'in', to: 'r1', label: '10.10.20.55', kind: 'request', delaySec: 0 },
              { from: 'r1', to: 'nh1', label: 'LPM → /24', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'rt-q1',
            prompt: 'A router has routes to 10.0.0.0/8 (Connected/Static), 10.5.0.0/16 (OSPF), and 10.5.4.0/24 (RIP). Which route is chosen for destination 10.5.4.99?',
            options: ['10.0.0.0/8 because Static has AD 1', '10.5.0.0/16 because OSPF beats RIP', '10.5.4.0/24 because /24 is the Longest Prefix Match', 'Packet is load-balanced across all three'],
            correctIndex: 2,
            explanation: 'Longest Prefix Match ALWAYS takes precedence over Administrative Distance and metric. /24 matches 24 bits vs 16 or 8.',
          },
        ],
      },
      {
        id: 'ospf-dynamic-routing',
        moduleId: 'm04-routing',
        title: 'Dynamic Routing: RIP, OSPF & ECMP',
        subtitle: 'Link-state Dijkstra shortest paths vs distance-vector hop counts and equal-cost load sharing.',
        durationMin: 11,
        difficulty: 'Intermediate',
        prerequisites: ['Routing Tables & Longest Prefix Match'],
        objectives: [
          'Contrast Distance-Vector (RIP hop count) with Link-State (OSPF bandwidth cost)',
          'Trace OSPF neighbor discovery, LSDB flooding, and Dijkstra SPF tree calculation',
          'Use Equal-Cost Multi-Path (ECMP) to load-share across parallel links',
        ],
        realWorldApplication:
          'OSPF Area 0 backbones and ECMP are the standard interior routing engine inside enterprise campuses and Spine-Leaf data centers.',
        references: ['RFC 2328 (OSPFv2)', 'RFC 2453 (RIPv2)'],
        steps: [
          {
            id: 'os1',
            shortTitle: 'Cost vs Hops',
            tag: 'PROTOCOL',
            heading: 'Why OSPF avoids a slow 1-hop link in favor of fast 2-hop fiber',
            paragraphs: [
              '`RIP` counts only hops — it would send traffic across a single congested 10 Mbps T1 link rather than two blazing 10 Gbps fiber links!',
              '`OSPF` builds a full topology map (`LSDB`) via Link-State Advertisements (`LSA`) and runs `Dijkstra’s SPF` algorithm using bandwidth-based **Cost** (`Reference BW / Link BW`), choosing the fastest path automatically.',
            ],
            keyIdea:
              'When two OSPF paths tie with identical lowest cost, routers install both next-hops using ECMP and hash flows across both links simultaneously.',
            metrics: [
              { label: 'PROTOCOL', value: 'OSPFv2 (AD 110)' },
              { label: 'ALGORITHM', value: 'Dijkstra SPF' },
              { label: 'DIRECT COST', value: '100 (Slow)', tone: 'coral' },
              { label: 'FIBER COST', value: '2 (1+1)', tone: 'green' },
              { label: 'CONVERGENCE', value: 'Milliseconds' },
            ],
            nodes: [
              { id: 'r1', label: 'R1 (Area 0)', sublabel: 'SPF Root', kind: 'router', x: 145, y: 215, highlight: 'green' },
              { id: 'r2', label: 'R2 (10G)', sublabel: 'Cost = 1', kind: 'router', x: 400, y: 115, highlight: 'green' },
              { id: 'r3', label: 'R3 (Dest)', sublabel: '10.20.0.0/24', kind: 'router', x: 655, y: 215, highlight: 'green' },
            ],
            links: [
              { from: 'r1', to: 'r2', label: '10G (Cost 1)', color: 'green' },
              { from: 'r2', to: 'r3', label: '10G (Cost 1)', color: 'green' },
              { from: 'r1', to: 'r3', label: '10M Backup (Cost 100)', color: 'coral', dashed: true },
            ],
            flows: [
              { from: 'r1', to: 'r2', label: 'OSPF Best (Cost 2)', kind: 'request', delaySec: 0 },
              { from: 'r2', to: 'r3', label: '10G Fiber', kind: 'response', delaySec: 0.9 },
            ],
          },
        ],
        quiz: [
          {
            id: 'os-q1',
            prompt: 'Which algorithm does OSPF execute on its Link-State Database (LSDB) to compute loop-free shortest paths?',
            options: ['Bellman-Ford', 'Dijkstra SPF', 'CSMA/CD', 'Diffie-Hellman'],
            correctIndex: 1,
            explanation: 'OSPF is a link-state protocol that runs Dijkstra’s Shortest Path First (SPF) algorithm over its synchronized LSDB.',
          },
        ],
      },
      {
        id: 'bgp-autonomous-systems',
        moduleId: 'm04-routing',
        title: 'BGP & Autonomous Systems',
        subtitle: 'The policy-driven path-vector protocol that glues the entire global Internet together.',
        durationMin: 11,
        difficulty: 'Advanced',
        prerequisites: ['Dynamic Routing: RIP, OSPF & ECMP'],
        objectives: [
          'Define Autonomous Systems (ASNs) and eBGP vs iBGP peering over TCP port 179',
          'Prevent inter-domain loops using the AS_PATH attribute',
          'Understand BGP policy attributes: Local Preference, AS_PATH length, and MED',
        ],
        realWorldApplication:
          'ISPs, cloud providers (AWS AS16509, Google AS15169, Cloudflare AS13335), and enterprises exchange global reachability using BGP-4.',
        references: ['RFC 4271 (BGP-4)'],
        steps: [
          {
            id: 'bgp1',
            shortTitle: 'AS_PATH Policy',
            tag: 'PROTOCOL',
            heading: 'Routing by business policy across Autonomous Systems',
            paragraphs: [
              'Inside one company, OSPF optimizes for speed. Between independent networks (`Autonomous Systems`, each with a unique ASN), `BGP-4` optimizes for **policy, contracts, and loop prevention** over `TCP/179`.',
              'As a prefix advertisement (`198.51.100.0/24`) crosses each AS, the router prepends its own ASN to `AS_PATH`. If a router ever sees its own ASN already inside `AS_PATH`, it drops the update — guaranteeing loop-free global routing!',
            ],
            keyIdea:
              'BGP is not a fastest-speed protocol — engineers steer outbound traffic with LOCAL_PREF and influence inbound traffic with AS_PATH prepending.',
            metrics: [
              { label: 'TRANSPORT', value: 'TCP Port 179' },
              { label: 'EBGP AD', value: '20', tone: 'green' },
              { label: 'LOOP GUARD', value: 'AS_PATH Check' },
              { label: 'OUTBOUND KNOB', value: 'LOCAL_PREF', tone: 'violet' },
              { label: 'GLOBAL TABLE', value: '> 950k Prefixes' },
            ],
            nodes: [
              { id: 'as1', label: 'Enterprise', sublabel: 'AS 65001', kind: 'router', x: 145, y: 215, highlight: 'green' },
              { id: 'as2', label: 'Tier-1 ISP', sublabel: 'AS 3356', kind: 'cloud', x: 400, y: 130, highlight: 'violet' },
              { id: 'as3', label: 'Cloud Edge', sublabel: 'AS 15169', badge: '198.51.100.0/24', kind: 'server', x: 655, y: 215, highlight: 'blue' },
            ],
            links: [
              { from: 'as1', to: 'as2', label: 'eBGP TCP/179', color: 'green' },
              { from: 'as2', to: 'as3', label: 'eBGP Peering', color: 'violet' },
            ],
            flows: [
              { from: 'as3', to: 'as2', label: 'PATH: [15169]', kind: 'handshake', delaySec: 0 },
              { from: 'as2', to: 'as1', label: 'PATH: [3356, 15169]', kind: 'response', delaySec: 1.0 },
            ],
          },
        ],
        quiz: [
          {
            id: 'bgp-q1',
            prompt: 'How does eBGP prevent routing loops between Autonomous Systems?',
            options: [
              'By limiting routes to 15 hops maximum',
              'By rejecting any UPDATE whose AS_PATH already contains the router’s own ASN',
              'By running Spanning Tree BPDUs',
              'By encrypting updates with TLS',
            ],
            correctIndex: 1,
            explanation: 'Every eBGP speaker prepends its ASN to AS_PATH and discards any incoming update listing its own ASN.',
          },
        ],
      },
    ],
  },
];
