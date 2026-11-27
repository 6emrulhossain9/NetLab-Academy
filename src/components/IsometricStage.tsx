import React, { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  Pause,
  Play,
  Layers,
  Eye,
  Trash2,
  Send,
} from 'lucide-react';
import { IsoNode, IsoPacketFlow, LessonStep } from '../data/types';

interface IsometricStageProps {
  step: LessonStep;
  paused: boolean;
  onTogglePause: () => void;
  replayNonce: number;
  onReplay: () => void;
  speed: number;
  onCycleSpeed: () => void;
}

const OSI_LAYERS = [
  { num: 7, name: 'Application', tcpip: 'Application', pdu: 'Data', protocols: 'HTTP/3, DNS, DHCP, SSH, SMTP', devices: 'L7 Proxy, Browser, API Gateway', header: 'App Payload / HTTP Verbs', example: 'GET /products HTTP/2', color: 'var(--violet)' },
  { num: 6, name: 'Presentation', tcpip: 'Application', pdu: 'Data', protocols: 'TLS 1.3, JSON, Protobuf, UTF-8, gzip', devices: 'TLS Terminator, App Stack', header: 'TLS Record + Ciphertext', example: 'AES-256-GCM Encrypted Stream', color: 'var(--blue)' },
  { num: 5, name: 'Session', tcpip: 'Application', pdu: 'Data', protocols: 'TLS Session Resumption, RPC, NetBIOS', devices: 'OS Socket Layer', header: 'Session Tickets / Dialogs', example: 'Keep-Alive / Session ID', color: 'var(--blue)' },
  { num: 4, name: 'Transport', tcpip: 'Transport', pdu: 'Segment / Datagram', protocols: 'TCP (RFC 9293), UDP, QUIC', devices: 'L4 Load Balancer, Stateful FW', header: 'Src/Dst Port, Seq, Ack, Flags, Win', example: 'TCP 51420 → 443 [SYN]', color: 'var(--green)' },
  { num: 3, name: 'Network', tcpip: 'Internet', pdu: 'Packet', protocols: 'IPv4, IPv6, ICMP, OSPF, BGP, IPsec', devices: 'Router, Layer 3 Switch', header: 'Src/Dst IP, TTL, Protocol, DSCP', example: '192.168.1.10 → 93.184.216.34', color: 'var(--amber)' },
  { num: 2, name: 'Data Link', tcpip: 'Network Access', pdu: 'Frame', protocols: 'Ethernet 802.3, Wi-Fi 802.11, 802.1Q, ARP', devices: 'Switch, Bridge, NIC, Wi-Fi AP', header: 'Src/Dst MAC, VLAN Tag, FCS', example: 'AA:BB:01 → 00:50:GW (0x0800)', color: 'var(--coral)' },
  { num: 1, name: 'Physical', tcpip: 'Network Access', pdu: 'Bits', protocols: '1000BASE-T, Fiber SFP+, RF OFDM', devices: 'Cables, Transceivers, Repeaters', header: 'Preamble + Electrical/Light Pulses', example: '10101010 11010011 ...', color: 'var(--paper)' },
];

const SWITCH_HOSTS = [
  { id: 'A', name: 'PC-A', mac: 'AA:11:00:01', port: 'Gi0/1' },
  { id: 'B', name: 'PC-B', mac: 'BB:22:00:02', port: 'Gi0/2' },
  { id: 'C', name: 'PC-C', mac: 'CC:33:00:03', port: 'Gi0/3' },
  { id: 'S', name: 'Server', mac: 'DD:44:00:99', port: 'Gi0/4' },
];

const NODE_HIGHLIGHT_FILL: Record<NonNullable<IsoNode['highlight']>, string> = {
  green: 'var(--green)',
  violet: 'var(--violet)',
  coral: 'var(--coral)',
  amber: 'var(--amber)',
  blue: 'var(--blue)',
  none: 'var(--surface-elevated)',
};

const FLOW_COLORS: Record<IsoPacketFlow['kind'], { bg: string; dot: string; text: string }> = {
  request: { bg: '#fcdcbd', dot: '#d0683a', text: '#5c2810' },
  response: { bg: '#cfe3b2', dot: '#3f8f4e', text: '#1f3b1c' },
  handshake: { bg: '#e7ddf5', dot: '#7c63d0', text: '#3d2870' },
  broadcast: { bg: '#f6e6c9', dot: '#c2811a', text: '#5c3c06' },
  alert: { bg: '#f8d5cf', dot: '#c0392b', text: '#7d241d' },
};

function renderIsoNodeGlyph(node: IsoNode) {
  const fill = NODE_HIGHLIGHT_FILL[node.highlight ?? 'none'];
  return (
    <g transform={`translate(${node.x}, ${node.y})`} opacity={node.dimmed ? 0.45 : 1}>
      {/* Isometric tactile plinth base */}
      <path
        d="M 0 -22 L 48 2 L 0 26 L -48 2 Z"
        fill="var(--card)"
        stroke="var(--ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M -48 2 L 0 26 L 0 34 L -48 10 Z"
        fill="var(--line)"
        stroke="var(--ink)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M 48 2 L 0 26 L 0 34 L 48 10 Z"
        fill="var(--line-strong)"
        stroke="var(--ink)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Device-specific isometric sculpture */}
      {node.kind === 'laptop' && (
        <g transform="translate(0, -10)">
          {/* Screen */}
          <path d="M -20 -20 L 14 -36 L 14 -10 L -20 6 Z" fill="var(--ink)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M -16 -17 L 10 -30 L 10 -12 L -16 1 Z" fill={fill} />
          {/* Keyboard base */}
          <path d="M -20 6 L 14 -10 L 32 0 L -2 16 Z" fill="var(--surface-elevated)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="-8" y1="5" x2="10" y2="-3" stroke="var(--muted)" strokeWidth="1.2" strokeDasharray="3 2" />
        </g>
      )}

      {(node.kind === 'switch' || node.kind === 'wifi') && (
        <g transform="translate(0, -6)">
          <path d="M 0 -18 L 30 -3 L 0 12 L -30 -3 Z" fill={fill} stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M -30 -3 L 0 12 L 0 20 L -30 5 Z" fill="var(--surface-elevated)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M 30 -3 L 0 12 L 0 20 L 30 5 Z" fill="var(--line)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          {node.kind === 'switch' ? (
            <>
              <path d="M -10 -4 L 10 -4 M 5 -7 L 10 -4 L 5 -1" stroke="var(--ink)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
              <path d="M 10 2 L -10 2 M -5 -1 L -10 2 L -5 5" stroke="var(--ink)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M -10 -14 Q 0 -24 10 -14" stroke="var(--ink)" strokeWidth="1.5" fill="none" />
              <path d="M -5 -9 Q 0 -15 5 -9" stroke="var(--ink)" strokeWidth="1.5" fill="none" />
              <circle cx="0" cy="-4" r="2.2" fill="var(--ink)" />
            </>
          )}
        </g>
      )}

      {node.kind === 'router' && (
        <g transform="translate(0, -8)">
          <ellipse cx="0" cy="4" rx="26" ry="13" fill="var(--line)" stroke="var(--ink)" strokeWidth="1.6" />
          <rect x="-26" y="-8" width="52" height="12" fill="var(--surface-elevated)" />
          <line x1="-26" y1="-8" x2="-26" y2="4" stroke="var(--ink)" strokeWidth="1.6" />
          <line x1="26" y1="-8" x2="26" y2="4" stroke="var(--ink)" strokeWidth="1.6" />
          <ellipse cx="0" cy="-8" rx="26" ry="13" fill={fill} stroke="var(--ink)" strokeWidth="1.6" />
          <path d="M -11 -12 L 11 -4 M -11 -4 L 11 -12" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {(node.kind === 'server' || node.kind === 'dns' || node.kind === 'container') && (
        <g transform="translate(0, -12)">
          <path d="M 0 -26 L 24 -14 L 0 -2 L -24 -14 Z" fill={fill} stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M -24 -14 L 0 -2 L 0 22 L -24 10 Z" fill="var(--surface-elevated)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M 24 -14 L 0 -2 L 0 22 L 24 10 Z" fill="var(--line)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="-18" y1="-3" x2="-6" y2="3" stroke="var(--ink)" strokeWidth="1.4" />
          <line x1="-18" y1="4" x2="-6" y2="10" stroke="var(--ink)" strokeWidth="1.4" />
          <circle cx="10" cy="1" r="2.2" fill="var(--green-3)" stroke="var(--ink)" strokeWidth="1" />
        </g>
      )}

      {node.kind === 'database' && (
        <g transform="translate(0, -10)">
          <ellipse cx="0" cy="10" rx="22" ry="10" fill="var(--line)" stroke="var(--ink)" strokeWidth="1.5" />
          <rect x="-22" y="-14" width="44" height="24" fill="var(--surface-elevated)" />
          <line x1="-22" y1="-14" x2="-22" y2="10" stroke="var(--ink)" strokeWidth="1.5" />
          <line x1="22" y1="-14" x2="22" y2="10" stroke="var(--ink)" strokeWidth="1.5" />
          <path d="M -22 -2 Q 0 8 22 -2" fill="none" stroke="var(--ink)" strokeWidth="1.3" />
          <ellipse cx="0" cy="-14" rx="22" ry="10" fill={fill} stroke="var(--ink)" strokeWidth="1.6" />
        </g>
      )}

      {(node.kind === 'firewall' || node.kind === 'attacker') && (
        <g transform="translate(0, -12)">
          <path
            d="M 0 -24 L 22 -14 V 2 C 22 14 0 22 0 22 C 0 22 -22 14 -22 2 V -14 Z"
            fill={fill}
            stroke="var(--ink)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {node.kind === 'firewall' ? (
            <path d="M -10 -4 H 10 M -10 3 H 10 M 0 -10 V 10" stroke="var(--ink)" strokeWidth="1.4" />
          ) : (
            <path d="M -7 -6 L 7 8 M 7 -6 L -7 8" stroke="var(--coral-ink)" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </g>
      )}

      {node.kind === 'cloud' && (
        <g transform="translate(0, -10)">
          <path
            d="M -22 8 H 22 C 28 8 32 3 32 -2 C 32 -8 27 -12 21 -12 C 19 -21 10 -26 1 -24 C -6 -23 -11 -18 -13 -12 C -21 -12 -28 -6 -28 1 C -28 5 -25 8 -22 8 Z"
            fill={fill}
            stroke="var(--ink)"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Optional top floating badge (like https://shop.example in reference) */}
      {node.badge && (
        <g transform="translate(0, -52)">
          <rect
            x={-Math.max(54, node.badge.length * 4.2 + 16)}
            y="-14"
            width={Math.max(108, node.badge.length * 8.4 + 32)}
            height="24"
            rx="12"
            fill="var(--surface-elevated)"
            stroke="var(--ink)"
            strokeWidth="1.6"
          />
          <text
            x="0"
            y="2"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="var(--ink)"
          >
            {node.badge}
          </text>
        </g>
      )}

      {/* Bottom capsule label (like `you` in reference) */}
      <g transform="translate(0, 48)">
        <rect
          x={-Math.max(46, node.label.length * 4 + 14)}
          y="-11"
          width={Math.max(92, node.label.length * 8 + 28)}
          height="22"
          rx="11"
          fill="var(--surface-elevated)"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
        <text
          x="0"
          y="4"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="var(--ink)"
        >
          {node.label}
        </text>
      </g>

      {node.sublabel && (
        <text
          x="0"
          y="74"
          textAnchor="middle"
          fontSize="10"
          fill="var(--muted)"
        >
          {node.sublabel}
        </text>
      )}
    </g>
  );
}

export const IsometricStage: React.FC<IsometricStageProps> = ({
  step,
  paused,
  onTogglePause,
  replayNonce,
  onReplay,
  speed,
  onCycleSpeed,
}) => {
  const [inspectOpen, setInspectOpen] = useState(false);
  const [selectedOsi, setSelectedOsi] = useState<number>(step.activeOsiLayer ?? 7);
  const [encapPhase, setEncapPhase] = useState<'idle' | 'encap' | 'decap'>('idle');

  // Switch interactive lab state (when step.stageMode === 'switch-sim')
  const [swSrc, setSwSrc] = useState('A');
  const [swDst, setSwDst] = useState('S');
  const [camTable, setCamTable] = useState<{ mac: string; port: string; host: string }[]>([]);
  const [swLog, setSwLog] = useState<string>('Select a sender and receiver, then click Send Frame to watch CAM learning.');
  const [swLastAction, setSwLastAction] = useState<'idle' | 'flood' | 'unicast'>('idle');

  // Animated progress clock (0..1 looping) for smooth SVG packet animation
  const [animProgress, setAnimProgress] = useState(0);

  useEffect(() => {
    if (step.activeOsiLayer) {
      setSelectedOsi(step.activeOsiLayer);
    }
    setInspectOpen(false);
  }, [step.id, step.activeOsiLayer]);

  useEffect(() => {
    setAnimProgress(0);
  }, [step.id, replayNonce]);

  useEffect(() => {
    if (paused || step.stageMode === 'osi-stack' || step.stageMode === 'switch-sim') return;
    if (!step.flows || step.flows.length === 0) return;

    let rafId = 0;
    let lastTs = performance.now();
    const cycleMs = 3400 / speed;

    const tick = (now: number) => {
      const dt = now - lastTs;
      lastTs = now;
      setAnimProgress((prev) => (prev + dt / cycleMs) % 1);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, speed, step.id, step.flows, step.stageMode]);

  // Encapsulation auto-step animation for OSI stage
  useEffect(() => {
    if (encapPhase === 'idle') return;
    const timer = window.setInterval(() => {
      setSelectedOsi((curr) => {
        if (encapPhase === 'encap') {
          if (curr <= 1) {
            setEncapPhase('idle');
            return 1;
          }
          return curr - 1;
        } else {
          if (curr >= 7) {
            setEncapPhase('idle');
            return 7;
          }
          return curr + 1;
        }
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [encapPhase]);

  const handleSendSwitchFrame = () => {
    if (swSrc === swDst) {
      setSwLog('Choose two different hosts to send an Ethernet frame across the switch.');
      return;
    }
    const sender = SWITCH_HOSTS.find((h) => h.id === swSrc)!;
    const receiver = SWITCH_HOSTS.find((h) => h.id === swDst)!;

    const alreadyLearnedSrc = camTable.some((e) => e.mac === sender.mac);
    const knownDst = camTable.find((e) => e.mac === receiver.mac);

    const nextCam = alreadyLearnedSrc
      ? camTable
      : [...camTable, { mac: sender.mac, port: sender.port, host: sender.name }];

    setCamTable(nextCam);

    if (knownDst) {
      setSwLastAction('unicast');
      setSwLog(
        `CAM HIT: Switch already knows ${receiver.name} (${receiver.mac}) is on ${knownDst.port}. Forwarded strictly unicast out ${knownDst.port}!`
      );
    } else {
      setSwLastAction('flood');
      setSwLog(
        `CAM MISS: Learned ${sender.name} (${sender.mac}) on ${sender.port}. Destination ${receiver.mac} unknown → FLOODED out all other ports!`
      );
    }
  };

  const nodeMap = useMemo(() => {
    const map = new Map<string, IsoNode>();
    (step.nodes ?? []).forEach((n) => map.set(n.id, n));
    return map;
  }, [step.nodes]);

  const activeOsiObj = OSI_LAYERS.find((l) => l.num === selectedOsi) ?? OSI_LAYERS[0];

  return (
    <div className="nl-stage-box flex flex-1 flex-col min-h-[340px]">
      {/* Top Overlay Toolbar: Left Metrics + Right Playback Controls */}
      <div className="relative z-10 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 px-3 pt-2.5 pb-1">
        {/* Live Metric Telemetry Strip */}
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 min-w-0">
          {step.metrics.map((m, idx) => (
            <div
              key={`${m.label}-${idx}`}
              className="rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)]/95 px-2 py-1 min-w-[70px]"
            >
              <div className="text-[9px] font-semibold uppercase tracking-wider text-[var(--muted)] leading-tight whitespace-nowrap">
                {m.label}
              </div>
              <div
                className="mt-0.5 text-[11.5px] font-bold leading-tight whitespace-nowrap"
                style={{
                  color:
                    m.tone === 'green'
                      ? 'var(--green-ink)'
                      : m.tone === 'coral'
                        ? 'var(--coral-ink)'
                        : m.tone === 'violet'
                          ? 'var(--violet-ink)'
                          : m.tone === 'amber'
                            ? 'var(--amber-ink)'
                            : 'var(--ink)',
                }}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>

        {/* Stage Controls: Inspect, Speed, Replay, Pause */}
        <div className="flex items-center gap-1.5 shrink-0">
          {step.inspectPacket && step.inspectPacket.length > 0 && (
            <button
              type="button"
              onClick={() => setInspectOpen((v) => !v)}
              aria-label="Inspect packet headers"
              className="nl-btn-pop-sm flex h-[30px] items-center gap-1 rounded-lg px-2 text-[11px] font-bold cursor-pointer"
              style={{
                backgroundColor: inspectOpen ? 'var(--violet)' : 'var(--surface-elevated)',
                color: inspectOpen ? 'var(--violet-ink)' : 'var(--ink)',
              }}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">Packet</span>
            </button>
          )}
          {step.stageMode !== 'osi-stack' && step.stageMode !== 'switch-sim' && (
            <>
              <button
                type="button"
                onClick={onCycleSpeed}
                aria-label={`Animation speed ${speed}x`}
                className="nl-btn-pop-sm flex h-[30px] items-center rounded-lg bg-[var(--surface-elevated)] px-2 text-[11px] font-bold text-[var(--ink)] cursor-pointer"
              >
                {speed}×
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="nl-btn-pop-sm flex h-[30px] items-center gap-1 rounded-lg bg-[var(--surface-elevated)] px-2.5 text-[11px] font-bold text-[var(--ink)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay</span>
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                className="nl-btn-pop-sm flex h-[30px] items-center gap-1 rounded-lg bg-[var(--surface-elevated)] px-2.5 text-[11px] font-bold text-[var(--ink)] cursor-pointer"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span>{paused ? 'Play' : 'Pause'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stage Body */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden px-3 pb-8">
        {/* Interactive OSI 7-Layer Stack Stage */}
        {step.stageMode === 'osi-stack' ? (
          <div className="grid w-full max-w-[780px] grid-cols-1 md:grid-cols-12 gap-4 items-center py-2">
            <div className="md:col-span-6 space-y-1.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Click a Layer to Inspect
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOsi(7);
                      setEncapPhase('encap');
                    }}
                    className="nl-btn-pop-sm rounded-md px-2 py-1 text-[10.5px] font-bold cursor-pointer"
                    style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
                  >
                    Encapsulate ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOsi(1);
                      setEncapPhase('decap');
                    }}
                    className="nl-btn-pop-sm rounded-md bg-[var(--surface-elevated)] px-2 py-1 text-[10.5px] font-bold text-[var(--ink)] cursor-pointer"
                  >
                    Decapsulate ↑
                  </button>
                </div>
              </div>
              {OSI_LAYERS.map((layer) => {
                const isSelected = layer.num === selectedOsi;
                return (
                  <button
                    key={layer.num}
                    type="button"
                    onClick={() => {
                      setEncapPhase('idle');
                      setSelectedOsi(layer.num);
                    }}
                    className={
                      isSelected
                        ? 'nl-btn-pop-sm flex w-full items-center justify-between rounded-lg px-3 py-2 text-left cursor-pointer'
                        : 'flex w-full items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-left hover:border-[var(--ink)] transition-colors cursor-pointer'
                    }
                    style={isSelected ? { backgroundColor: layer.color } : undefined}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[var(--ink)] bg-[var(--surface-elevated)] text-[11px] font-bold text-[var(--ink)]">
                        {layer.num}
                      </span>
                      <span className="text-[12.5px] font-bold text-[var(--ink)]">
                        {layer.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--ink-2)]">{layer.pdu}</span>
                  </button>
                );
              })}
            </div>

            <div className="md:col-span-6 nl-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  <Layers className="h-3.5 w-3.5" />
                  OSI Layer {activeOsiObj.num}
                </span>
                <span
                  className="rounded-md border border-[var(--ink)] px-2 py-0.5 text-[10.5px] font-bold"
                  style={{ backgroundColor: activeOsiObj.color, color: 'var(--ink)' }}
                >
                  TCP/IP: {activeOsiObj.tcpip}
                </span>
              </div>
              <h3 className="text-[16px] font-extrabold text-[var(--ink)]">
                Layer {activeOsiObj.num} — {activeOsiObj.name}
              </h3>
              <dl className="space-y-2 text-[12px]">
                <div className="flex justify-between gap-2 border-b border-[var(--line-soft)] pb-1.5">
                  <dt className="text-[var(--muted)]">Data Unit (PDU)</dt>
                  <dd className="font-bold text-[var(--ink)] text-right">{activeOsiObj.pdu}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[var(--line-soft)] pb-1.5">
                  <dt className="text-[var(--muted)]">Protocols</dt>
                  <dd className="font-semibold text-[var(--ink)] text-right">{activeOsiObj.protocols}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[var(--line-soft)] pb-1.5">
                  <dt className="text-[var(--muted)]">Devices</dt>
                  <dd className="font-semibold text-[var(--ink)] text-right">{activeOsiObj.devices}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[var(--line-soft)] pb-1.5">
                  <dt className="text-[var(--muted)]">Header Fields</dt>
                  <dd className="font-semibold text-[var(--ink)] text-right">{activeOsiObj.header}</dd>
                </div>
                <div className="pt-1">
                  <dt className="text-[10.5px] uppercase text-[var(--muted)]">Live Wire Example</dt>
                  <dd className="mt-1 rounded-md border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1.5 font-semibold text-[var(--ink)]">
                    {activeOsiObj.example}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        ) : step.stageMode === 'switch-sim' ? (
          /* Interactive Layer 2 Switch Simulator Stage */
          <div className="grid w-full max-w-[780px] grid-cols-1 md:grid-cols-12 gap-4 items-start py-2">
            <div className="md:col-span-7 nl-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Live L2 Switch Forwarder
                </span>
                <span
                  className="rounded-md border border-[var(--line-strong)] px-2 py-0.5 text-[10.5px] font-bold"
                  style={{
                    backgroundColor:
                      swLastAction === 'unicast'
                        ? 'var(--green)'
                        : swLastAction === 'flood'
                          ? 'var(--amber)'
                          : 'var(--paper)',
                    color: 'var(--ink)',
                  }}
                >
                  {swLastAction === 'unicast'
                    ? 'UNICAST FORWARD'
                    : swLastAction === 'flood'
                      ? 'UNKNOWN UNICAST FLOOD'
                      : 'READY'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] font-semibold text-[var(--muted)]">
                  Source Host
                  <select
                    value={swSrc}
                    onChange={(e) => setSwSrc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-[12px] font-bold text-[var(--ink)]"
                  >
                    {SWITCH_HOSTS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.mac})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-semibold text-[var(--muted)]">
                  Destination Host
                  <select
                    value={swDst}
                    onChange={(e) => setSwDst(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-[12px] font-bold text-[var(--ink)]"
                  >
                    {SWITCH_HOSTS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.mac})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSendSwitchFrame}
                  className="nl-btn-pop flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12px] font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Ethernet Frame
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCamTable([]);
                    setSwLastAction('idle');
                    setSwLog('CAM MAC table cleared. Next frame will trigger unknown-unicast flooding.');
                  }}
                  className="nl-btn-ghost flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear CAM
                </button>
              </div>

              <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 text-[12px] text-[var(--ink)]">
                {swLog}
              </div>

              {/* Port visual strip */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                {SWITCH_HOSTS.map((h) => {
                  const isSender = h.id === swSrc && swLastAction !== 'idle';
                  const isReceiver = h.id === swDst && swLastAction !== 'idle';
                  const isFlooded = swLastAction === 'flood' && h.id !== swSrc;
                  return (
                    <div
                      key={h.id}
                      className="rounded-lg border p-2 text-center transition-colors"
                      style={{
                        borderColor: isSender || isReceiver ? 'var(--ink)' : 'var(--line)',
                        backgroundColor: isSender
                          ? 'var(--blue)'
                          : isReceiver
                            ? 'var(--green)'
                            : isFlooded
                              ? 'var(--amber)'
                              : 'var(--surface-elevated)',
                      }}
                    >
                      <div className="text-[11px] font-bold text-[var(--ink)]">{h.name}</div>
                      <div className="text-[9.5px] text-[var(--muted)]">{h.port}</div>
                      <div className="text-[9px] font-semibold text-[var(--ink-2)] mt-0.5">{h.mac}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live CAM Table */}
            <div className="md:col-span-5 nl-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Switch MAC (CAM) Table
                </span>
                <span className="text-[11px] font-bold text-[var(--ink)]">
                  {camTable.length} / 4 learned
                </span>
              </div>
              {camTable.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--line-strong)] p-4 text-center text-[11.5px] text-[var(--muted)]">
                  Table empty — send a frame to watch the switch learn the sender&apos;s MAC on ingress.
                </div>
              ) : (
                <table className="w-full text-left text-[11.5px]">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[10px] uppercase text-[var(--muted)]">
                      <th className="py-1.5">MAC Address</th>
                      <th className="py-1.5">Port</th>
                      <th className="py-1.5">Host</th>
                    </tr>
                  </thead>
                  <tbody>
                    {camTable.map((row) => (
                      <tr key={row.mac} className="border-b border-[var(--line-soft)]">
                        <td className="py-1.5 font-bold text-[var(--ink)]">{row.mac}</td>
                        <td className="py-1.5 text-[var(--ink-2)]">{row.port}</td>
                        <td className="py-1.5 text-[var(--muted)]">{row.host}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ) : (
          /* Default Tactile Isometric SVG Diagram Stage (Matches designed-to-scale.vercel.app) */
          <svg
            viewBox="0 0 800 420"
            role="img"
            aria-label={step.heading}
            className="h-full w-full max-h-[460px] select-none"
          >
            <defs>
              {/* Isometric Diamond Grid Pattern */}
              <pattern
                id="nl-iso-grid"
                width="48"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 24 0 L 48 14 L 24 28 L 0 14 Z"
                  fill="none"
                  stroke="var(--grid-stroke)"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="nl-grid-fade" cx="50%" cy="52%" r="48%">
                <stop offset="55%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
              <mask id="nl-iso-mask">
                <rect x="0" y="0" width="800" height="420" fill="url(#nl-grid-fade)" />
              </mask>
            </defs>

            {/* Isometric Grid Background with Soft Radial Fade */}
            <rect
              x="0"
              y="0"
              width="800"
              height="420"
              fill="url(#nl-iso-grid)"
              mask="url(#nl-iso-mask)"
            />

            {/* Links */}
            {(step.links ?? []).map((link, idx) => {
              const fromNode = nodeMap.get(link.from);
              const toNode = nodeMap.get(link.to);
              if (!fromNode || !toNode) return null;
              const strokeColor =
                link.color === 'green'
                  ? 'var(--green-3)'
                  : link.color === 'coral'
                    ? '#d9534f'
                    : link.color === 'violet'
                      ? '#7c63d0'
                      : link.color === 'blue'
                        ? '#2f86ce'
                        : link.color === 'amber'
                          ? '#d08b26'
                          : 'var(--line-strong)';
              const midX = (fromNode.x + toNode.x) / 2;
              const midY = (fromNode.y + toNode.y) / 2;
              return (
                <g key={`${link.from}-${link.to}-${idx}`}>
                  <line
                    x1={fromNode.x}
                    y1={fromNode.y + 4}
                    x2={toNode.x}
                    y2={toNode.y + 4}
                    stroke={strokeColor}
                    strokeWidth="2.4"
                    strokeDasharray={link.dashed ? '6 5' : undefined}
                    strokeLinecap="round"
                  />
                  {link.label && (
                    <g transform={`translate(${midX}, ${midY - 8})`}>
                      <rect
                        x={-(link.label.length * 3.3 + 8)}
                        y="-9"
                        width={link.label.length * 6.6 + 16}
                        height="17"
                        rx="6"
                        fill="var(--stage)"
                        stroke="var(--line)"
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="3"
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="600"
                        fill="var(--muted)"
                      >
                        {link.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Isometric Device Nodes */}
            {(step.nodes ?? []).map((node) => (
              <React.Fragment key={node.id}>{renderIsoNodeGlyph(node)}</React.Fragment>
            ))}

            {/* Animated Traveling Packets */}
            {(step.flows ?? []).map((flow, idx) => {
              const fromNode = nodeMap.get(flow.from);
              const toNode = nodeMap.get(flow.to);
              if (!fromNode || !toNode) return null;
              const flowCount = step.flows?.length ?? 1;
              const phaseSeed = (idx + 1) / (flowCount + 1);
              const t = (animProgress + phaseSeed) % 1;
              // Smooth ease-in-out
              const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
              const px = fromNode.x + (toNode.x - fromNode.x) * eased;
              const laneShift = flowCount > 1 ? (idx % 2 === 0 ? -12 : 12) : 0;
              const py = fromNode.y + 4 + (toNode.y - fromNode.y) * eased + laneShift;
              const style = FLOW_COLORS[flow.kind];
              const w = Math.max(66, flow.label.length * 6.8 + 20);

              return (
                <g key={`${flow.from}-${flow.to}-${idx}`} transform={`translate(${px}, ${py - 18})`}>
                  <circle cx="0" cy={18 - laneShift} r="5" fill={style.dot} stroke="var(--ink)" strokeWidth="1.5" />
                  <rect
                    x={-w / 2}
                    y="-12"
                    width={w}
                    height="22"
                    rx="11"
                    fill={style.bg}
                    stroke="var(--ink)"
                    strokeWidth="1.5"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill={style.text}
                  >
                    {flow.label}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {/* Packet Inspector Popover Overlay */}
        {inspectOpen && step.inspectPacket && (
          <div className="nl-card absolute right-3 top-1 z-20 w-[310px] max-w-[92%] p-3 shadow-xl">
            <div className="mb-2 flex items-center justify-between border-b border-[var(--line)] pb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink)]">
                Packet Header Inspector
              </span>
              <button
                type="button"
                onClick={() => setInspectOpen(false)}
                className="text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="space-y-2">
              {step.inspectPacket.map((f, i) => (
                <div key={i} className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-2">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-[var(--violet-ink)]">{f.layer}</span>
                    <span className="text-[var(--muted)]">{f.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11.5px] font-bold text-[var(--ink)]">{f.value}</div>
                  <div className="mt-0.5 text-[10.5px] text-[var(--muted)]">{f.notes}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Legend Bar (Matches Reference) */}
      {step.legend && step.legend.length > 0 && step.stageMode !== 'osi-stack' && step.stageMode !== 'switch-sim' && (
        <div className="absolute bottom-2.5 left-3.5 flex items-center gap-4 text-[11px] text-[var(--muted)]">
          {step.legend.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--ink)]"
                style={{ backgroundColor: FLOW_COLORS[item.kind].dot }}
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
