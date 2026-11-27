import React, { useMemo, useRef, useState } from 'react';
import {
  Play,
  Plus,
  Link2,
  Terminal,
  RefreshCw,
  Trash2,
  Shield,
  Laptop,
  Server,
  Router,
  Network,
  Globe,
  CheckCircle2,
  XCircle,
  Unlink,
  Sparkles,
} from 'lucide-react';
import {
  DeviceKind,
  NetworkTopology,
  PRESET_TOPOLOGIES,
  SimulationResult,
  cloneTopology,
  executeTerminalCommand,
  simulatePacket,
} from '../engine/networkSim';

interface NetLabWorkspaceProps {
  topology: NetworkTopology;
  onTopologyChange: (next: NetworkTopology) => void;
  onAskTutor: (prompt: string) => void;
}

const KIND_META: Record<DeviceKind, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  pc: { label: 'PC', color: 'var(--green)', icon: Laptop },
  switch: { label: 'Switch', color: 'var(--blue)', icon: Network },
  router: { label: 'Router', color: 'var(--amber)', icon: Router },
  server: { label: 'Server', color: 'var(--violet)', icon: Server },
  dns: { label: 'DNS', color: 'var(--violet)', icon: Globe },
  firewall: { label: 'Firewall', color: 'var(--coral)', icon: Shield },
};

export const NetLabWorkspace: React.FC<NetLabWorkspaceProps> = ({
  topology,
  onTopologyChange,
  onAskTutor,
}) => {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(topology.devices[0]?.id ?? '');
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);
  const [connectMode, setConnectMode] = useState(false);
  const [connectStartId, setConnectStartId] = useState<string | null>(null);

  // Packet simulation controls
  const [srcId, setSrcId] = useState<string>(
    topology.devices.find((d) => d.kind === 'pc')?.id ?? topology.devices[0]?.id ?? ''
  );
  const [dstIp, setDstIp] = useState<string>(
    topology.devices.find((d) => d.kind === 'server')?.ip ?? '10.0.2.10'
  );
  const [protocol, setProtocol] = useState<'ICMP' | 'TCP' | 'UDP'>('TCP');
  const [dstPort, setDstPort] = useState<number>(443);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);

  // Right inspector tab
  const [panelTab, setPanelTab] = useState<'inspect' | 'trace' | 'terminal'>('inspect');

  // Terminal state
  const [termInput, setTermInput] = useState('');
  const [termLines, setTermLines] = useState<string[]>([
    'NetLab Simulated Shell v1.0 — educational network sandbox (no real OS commands executed).',
    'Type `help` or try `ping 10.0.2.10`, `traceroute 10.0.2.10`, `dig web.corp.local`, `arp -a`.',
  ]);

  // Dragging state
  const svgRef = useRef<SVGSVGElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const selectedDevice = topology.devices.find((d) => d.id === selectedDeviceId) ?? null;
  const selectedLink = topology.links.find((l) => l.id === selectedLinkId) ?? null;

  const activeHopLinks = useMemo(() => {
    if (!simResult) return new Set<string>();
    return new Set(simResult.hops.map((h) => h.linkId).filter((id): id is string => Boolean(id)));
  }, [simResult]);

  const activeHopDevices = useMemo(() => {
    if (!simResult) return new Set<string>();
    return new Set(simResult.hops.map((h) => h.deviceId));
  }, [simResult]);

  const loadPreset = (presetId: string) => {
    const preset = PRESET_TOPOLOGIES.find((p) => p.id === presetId);
    if (!preset) return;
    const fresh = cloneTopology(preset);
    onTopologyChange(fresh);
    const firstPc = fresh.devices.find((d) => d.kind === 'pc') ?? fresh.devices[0];
    const firstSrv = fresh.devices.find((d) => d.kind === 'server' || (d.ip && d.id !== firstPc?.id));
    setSelectedDeviceId(firstPc?.id ?? '');
    setSrcId(firstPc?.id ?? '');
    setDstIp(firstSrv?.ip ?? '');
    setSelectedLinkId(null);
    setSimResult(null);
  };

  const handleAddDevice = (kind: DeviceKind) => {
    const idx = topology.devices.length + 1;
    const id = `${kind}-${Date.now().toString(36).slice(-4)}`;
    const hexByte = ((idx * 17) % 240 + 10).toString(16).toUpperCase().padStart(2, '0');
    const newDev = {
      id,
      name: `${KIND_META[kind].label} ${idx}`,
      kind,
      x: 160 + ((idx * 95) % 620),
      y: 120 + ((idx * 65) % 210),
      ip: kind === 'switch' ? '' : `192.168.10.${Math.min(250, 30 + idx)}`,
      cidr: 24,
      mac: `AA:BB:CC:00:${hexByte}:${hexByte}`,
      gateway: kind === 'switch' || kind === 'router' ? '' : '192.168.10.1',
      vlan: 10,
      routes: [],
      macTable: [],
      arpTable: [],
      firewallRules:
        kind === 'firewall'
          ? [{ id: 'fw-default', action: 'allow' as const, protocol: 'ANY' as const, note: 'Permit all (edit in lab)' }]
          : undefined,
    };
    const next = cloneTopology(topology);
    next.devices.push(newDev);
    onTopologyChange(next);
    setSelectedDeviceId(id);
    setSelectedLinkId(null);
  };

  const handleDeviceClick = (devId: string) => {
    if (connectMode) {
      if (!connectStartId) {
        setConnectStartId(devId);
      } else if (connectStartId !== devId) {
        const exists = topology.links.some(
          (l) =>
            (l.from === connectStartId && l.to === devId) ||
            (l.from === devId && l.to === connectStartId)
        );
        if (!exists) {
          const next = cloneTopology(topology);
          const srcDev = next.devices.find((d) => d.id === connectStartId);
          next.links.push({
            id: `lnk-${Date.now().toString(36).slice(-4)}`,
            from: connectStartId,
            to: devId,
            up: true,
            mode: 'access',
            vlan: srcDev?.vlan ?? 10,
            latencyMs: 1.0,
          });
          onTopologyChange(next);
        }
        setConnectStartId(null);
        setConnectMode(false);
      }
      return;
    }
    setSelectedDeviceId(devId);
    setSelectedLinkId(null);
  };

  const handleUpdateDevice = (patch: Partial<NetworkTopology['devices'][number]>) => {
    if (!selectedDevice) return;
    const next = cloneTopology(topology);
    const target = next.devices.find((d) => d.id === selectedDevice.id);
    if (!target) return;
    Object.assign(target, patch);
    onTopologyChange(next);
  };

  const handleDeleteSelectedDevice = () => {
    if (!selectedDevice) return;
    const next = cloneTopology(topology);
    next.devices = next.devices.filter((d) => d.id !== selectedDevice.id);
    next.links = next.links.filter(
      (l) => l.from !== selectedDevice.id && l.to !== selectedDevice.id
    );
    onTopologyChange(next);
    setSelectedDeviceId(next.devices[0]?.id ?? '');
    setSimResult(null);
  };

  const handleToggleLinkUp = (linkId: string) => {
    const next = cloneTopology(topology);
    const link = next.links.find((l) => l.id === linkId);
    if (link) {
      link.up = !link.up;
      onTopologyChange(next);
    }
  };

  const handleToggleLinkMode = (linkId: string) => {
    const next = cloneTopology(topology);
    const link = next.links.find((l) => l.id === linkId);
    if (link) {
      link.mode = link.mode === 'access' ? 'trunk' : 'access';
      onTopologyChange(next);
    }
  };

  const handleDeleteLink = (linkId: string) => {
    const next = cloneTopology(topology);
    next.links = next.links.filter((l) => l.id !== linkId);
    onTopologyChange(next);
    setSelectedLinkId(null);
  };

  const handleRunSimulation = () => {
    const res = simulatePacket(topology, srcId, dstIp, protocol, dstPort);
    setSimResult(res);
    onTopologyChange(res.updatedTopology);
    setPanelTab('trace');
  };

  const handleRunTerminal = (cmdOverride?: string) => {
    const cmd = (cmdOverride ?? termInput).trim();
    if (!cmd) return;
    const activeHostId =
      selectedDevice && selectedDevice.ip
        ? selectedDevice.id
        : srcId || topology.devices.find((d) => d.ip)?.id || '';
    const hostName =
      topology.devices.find((d) => d.id === activeHostId)?.name.toLowerCase().replace(/\s+/g, '-') ??
      'host';
    const out = executeTerminalCommand(cmd, topology, activeHostId);
    if (out.updatedTopology) {
      onTopologyChange(out.updatedTopology);
    }
    if (out.clear) {
      setTermLines([]);
    } else {
      setTermLines((prev) => [...prev, `netlab@${hostName}:~$ ${cmd}`, ...out.lines]);
    }
    if (!cmdOverride) setTermInput('');
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(55, Math.min(895, ((e.clientX - rect.left) / rect.width) * 950));
    const y = Math.max(45, Math.min(395, ((e.clientY - rect.top) / rect.height) * 440));
    const next = cloneTopology(topology);
    const dev = next.devices.find((d) => d.id === draggingId);
    if (dev) {
      dev.x = Math.round(x);
      dev.y = Math.round(y);
      onTopologyChange(next);
    }
  };

  const endpointsWithIp = topology.devices.filter((d) => Boolean(d.ip));

  return (
    <div className="flex flex-1 min-w-0 flex-col xl:flex-row gap-3 p-2.5 sm:p-3 lg:h-full lg:overflow-hidden">
      {/* Left/Center Main Lab Sheet */}
      <section aria-label="Network topology canvas" className="nl-sheet flex flex-1 min-w-0 flex-col p-3.5 sm:p-4 lg:overflow-hidden">
        {/* Header + Preset Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line)] shrink-0">
          <div>
            <div className="text-[11px] font-semibold text-[var(--muted)]">
              Interactive Network Playground · Deterministic Educational Simulator
            </div>
            <h1 className="text-[20px] sm:text-[22px] font-extrabold text-[var(--ink)] leading-tight">
              {topology.name}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_TOPOLOGIES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => loadPreset(preset.id)}
                className={
                  topology.id === preset.id
                    ? 'nl-btn-pop-sm rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer'
                    : 'nl-btn-ghost rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer'
                }
                style={
                  topology.id === preset.id
                    ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' }
                    : undefined
                }
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Add Devices + Cable Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['pc', 'switch', 'router', 'server', 'firewall'] as DeviceKind[]).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => handleAddDevice(kind)}
                className="nl-btn-ghost flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                {KIND_META[kind].label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setConnectMode((m) => !m);
                setConnectStartId(null);
              }}
              aria-pressed={connectMode}
              className={
                connectMode
                  ? 'nl-btn-pop-sm flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer'
                  : 'nl-btn-ghost flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer'
              }
              style={
                connectMode ? { backgroundColor: 'var(--amber)', color: 'var(--amber-ink)' } : undefined
              }
            >
              <Link2 className="h-3 w-3" />
              {connectMode
                ? connectStartId
                  ? 'Click 2nd Device…'
                  : 'Click 1st Device…'
                : 'Connect Cable'}
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onAskTutor(
                `Help me understand or troubleshoot my current Net Lab topology "${topology.name}" (${topology.devices.length} devices, ${topology.links.length} links).`
              )
            }
            className="nl-btn-ghost flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer"
          >
            <Sparkles className="h-3 w-3" />
            AI Diagnose
          </button>
        </div>

        {/* Interactive SVG Topology Canvas */}
        <div className="nl-stage-box flex-1 min-h-[290px]">
          <svg
            ref={svgRef}
            viewBox="0 0 950 440"
            data-testid="netlab-canvas"
            className="h-full w-full select-none touch-none"
            onPointerMove={handleSvgPointerMove}
            onPointerUp={() => setDraggingId(null)}
            onPointerLeave={() => setDraggingId(null)}
          >
            <defs>
              <pattern id="nl-lab-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke="var(--grid-stroke)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect x="0" y="0" width="950" height="440" fill="url(#nl-lab-grid)" />

            {/* Links */}
            {topology.links.map((link) => {
              const a = topology.devices.find((d) => d.id === link.from);
              const b = topology.devices.find((d) => d.id === link.to);
              if (!a || !b) return null;
              const isSelected = selectedLinkId === link.id;
              const isInTrace = activeHopLinks.has(link.id);
              const midX = (a.x + b.x) / 2;
              const midY = (a.y + b.y) / 2;

              return (
                <g
                  key={link.id}
                  className="cursor-pointer"
                  onClick={() => {
                    setSelectedLinkId(link.id);
                    setPanelTab('inspect');
                  }}
                >
                  {/* Wider invisible hit target */}
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="14" />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={
                      !link.up
                        ? '#c0392b'
                        : isInTrace
                          ? simResult?.delivered
                            ? '#3f8f4e'
                            : '#c0392b'
                          : isSelected
                            ? 'var(--ink)'
                            : link.mode === 'trunk'
                              ? '#7c63d0'
                              : 'var(--line-strong)'
                    }
                    strokeWidth={isInTrace || isSelected ? 3.5 : 2.2}
                    strokeDasharray={!link.up ? '6 6' : link.mode === 'trunk' ? '10 3' : undefined}
                  />
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x="-29"
                      y="-9"
                      width="58"
                      height="18"
                      rx="6"
                      fill={!link.up ? 'var(--coral)' : 'var(--surface-elevated)'}
                      stroke={isSelected ? 'var(--ink)' : 'var(--line-strong)'}
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill={!link.up ? 'var(--coral-ink)' : 'var(--muted)'}
                    >
                      {!link.up ? 'DOWN' : link.mode === 'trunk' ? 'TRUNK' : `V${link.vlan}`}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Devices */}
            {topology.devices.map((dev) => {
              const meta = KIND_META[dev.kind];
              const isSelected = selectedDeviceId === dev.id;
              const isConnectSrc = connectStartId === dev.id;
              const isInTrace = activeHopDevices.has(dev.id);
              return (
                <g
                  key={dev.id}
                  transform={`translate(${dev.x}, ${dev.y})`}
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (!connectMode) setDraggingId(dev.id);
                    handleDeviceClick(dev.id);
                  }}
                >
                  {(isSelected || isConnectSrc || isInTrace) && (
                    <rect
                      x="-54"
                      y="-30"
                      width="108"
                      height="64"
                      rx="14"
                      fill="none"
                      stroke={isConnectSrc ? '#d08b26' : isInTrace ? '#3f8f4e' : 'var(--ink)'}
                      strokeWidth="2.2"
                      strokeDasharray={isConnectSrc ? '4 3' : undefined}
                    />
                  )}
                  <rect
                    x="-48"
                    y="-24"
                    width="96"
                    height="52"
                    rx="11"
                    fill="var(--surface-elevated)"
                    stroke="var(--ink)"
                    strokeWidth="1.6"
                  />
                  {/* Colored top accent bar */}
                  <rect
                    x="-48"
                    y="-24"
                    width="96"
                    height="16"
                    rx="10"
                    fill={meta.color}
                    stroke="var(--ink)"
                    strokeWidth="1.4"
                  />
                  <text x="0" y="-13" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="var(--ink)">
                    {meta.label.toUpperCase()} {dev.vlan ? `· V${dev.vlan}` : ''}
                  </text>
                  <text x="0" y="6" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--ink)">
                    {dev.name.slice(0, 14)}
                  </text>
                  <text x="0" y="20" textAnchor="middle" fontSize="9.5" fill="var(--muted)">
                    {dev.ip ? `${dev.ip}/${dev.cidr}` : 'Layer 2 Only'}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="pointer-events-none absolute bottom-2 left-3 text-[10.5px] text-[var(--muted)]">
            Drag devices to arrange · Click a device or cable to inspect/edit or simulate link failures
          </div>
        </div>

        {/* Bottom Packet Generator Bar */}
        <div className="nl-card mt-3 shrink-0 p-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col text-[10.5px] font-bold text-[var(--muted)] min-w-[140px] flex-1">
              Source Host
              <select
                value={srcId}
                onChange={(e) => setSrcId(e.target.value)}
                className="mt-1 h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 text-[12px] font-bold text-[var(--ink)]"
              >
                {endpointsWithIp.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.ip})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col text-[10.5px] font-bold text-[var(--muted)] min-w-[155px] flex-1">
              Destination IP
              <input
                type="text"
                value={dstIp}
                onChange={(e) => setDstIp(e.target.value)}
                list="netlab-dst-ips"
                className="mt-1 h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2.5 text-[12px] font-bold text-[var(--ink)]"
              />
              <datalist id="netlab-dst-ips">
                {endpointsWithIp.map((d) => (
                  <option key={d.id} value={d.ip}>
                    {d.name}
                  </option>
                ))}
              </datalist>
            </label>

            <label className="flex flex-col text-[10.5px] font-bold text-[var(--muted)] w-[92px]">
              Protocol
              <select
                value={protocol}
                onChange={(e) => setProtocol(e.target.value as 'ICMP' | 'TCP' | 'UDP')}
                className="mt-1 h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 text-[12px] font-bold text-[var(--ink)]"
              >
                <option value="ICMP">ICMP</option>
                <option value="TCP">TCP</option>
                <option value="UDP">UDP</option>
              </select>
            </label>

            {protocol !== 'ICMP' && (
              <label className="flex flex-col text-[10.5px] font-bold text-[var(--muted)] w-[84px]">
                Dst Port
                <input
                  type="number"
                  min={1}
                  max={65535}
                  value={dstPort}
                  onChange={(e) => setDstPort(Number(e.target.value))}
                  className="mt-1 h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 text-[12px] font-bold text-[var(--ink)]"
                />
              </label>
            )}

            <button
              type="button"
              onClick={handleRunSimulation}
              className="nl-btn-pop flex h-9 items-center gap-1.5 rounded-lg px-4 text-[12px] font-extrabold cursor-pointer"
              style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
            >
              <Play className="h-3.5 w-3.5" />
              Send Packet
            </button>
          </div>
        </div>
      </section>

      {/* Right Rail: Inspector | Hop Trace | Educational Terminal */}
      <aside className="nl-card flex w-full xl:w-[390px] shrink-0 flex-col p-3.5 lg:h-full overflow-hidden">
        <div className="flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--paper)] p-1 shrink-0">
          {([
            { id: 'inspect', label: 'Inspector' },
            { id: 'trace', label: `Trace (${simResult?.hops.length ?? 0})` },
            { id: 'terminal', label: 'Terminal' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPanelTab(t.id)}
              className={`flex-1 rounded-md py-1.5 text-[11.5px] font-bold cursor-pointer ${
                panelTab === t.id
                  ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-xs border border-[var(--line)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Device / Link Inspector */}
        {panelTab === 'inspect' && (
          <div className="nl-scroll flex-1 overflow-y-auto pt-3 pr-1 space-y-3">
            {selectedLink ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-extrabold text-[var(--ink)]">Cable Inspector</h2>
                  <button
                    type="button"
                    onClick={() => handleDeleteLink(selectedLink.id)}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-[var(--coral-ink)] hover:bg-[var(--coral)] cursor-pointer"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    Remove Cable
                  </button>
                </div>
                <p className="text-[12px] text-[var(--muted)]">
                  Connects{' '}
                  <strong className="text-[var(--ink)]">
                    {topology.devices.find((d) => d.id === selectedLink.from)?.name}
                  </strong>{' '}
                  ↔{' '}
                  <strong className="text-[var(--ink)]">
                    {topology.devices.find((d) => d.id === selectedLink.to)?.name}
                  </strong>
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleLinkUp(selectedLink.id)}
                    className="nl-btn-pop-sm flex-1 rounded-lg py-2 text-[11.5px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: selectedLink.up ? 'var(--green)' : 'var(--coral)',
                      color: selectedLink.up ? 'var(--green-ink)' : 'var(--coral-ink)',
                    }}
                  >
                    Link State: {selectedLink.up ? 'UP (Click to Cut)' : 'DOWN (Click to Restore)'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleLinkMode(selectedLink.id)}
                  className="nl-btn-ghost w-full rounded-lg py-2 text-[11.5px] font-bold cursor-pointer"
                >
                  Port Mode: {selectedLink.mode.toUpperCase()} (Toggle Access / 802.1Q Trunk)
                </button>
              </div>
            ) : selectedDevice ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-extrabold text-[var(--ink)]">
                    {selectedDevice.name}
                  </h2>
                  <button
                    type="button"
                    onClick={handleDeleteSelectedDevice}
                    aria-label={`Delete ${selectedDevice.name}`}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-[var(--coral-ink)] hover:bg-[var(--coral)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[10.5px] font-bold text-[var(--muted)]">
                    Hostname
                    <input
                      type="text"
                      value={selectedDevice.name}
                      onChange={(e) => handleUpdateDevice({ name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 py-1.5 text-[12px] font-bold text-[var(--ink)]"
                    />
                  </label>
                  <label className="text-[10.5px] font-bold text-[var(--muted)]">
                    VLAN ID
                    <input
                      type="number"
                      min={1}
                      max={4094}
                      value={selectedDevice.vlan}
                      onChange={(e) => handleUpdateDevice({ vlan: Number(e.target.value) })}
                      className="mt-1 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 py-1.5 text-[12px] font-bold text-[var(--ink)]"
                    />
                  </label>
                </div>

                {selectedDevice.kind !== 'switch' && (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="col-span-2 text-[10.5px] font-bold text-[var(--muted)]">
                        IPv4 Address
                        <input
                          type="text"
                          value={selectedDevice.ip}
                          onChange={(e) => handleUpdateDevice({ ip: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 py-1.5 text-[12px] font-bold text-[var(--ink)]"
                        />
                      </label>
                      <label className="text-[10.5px] font-bold text-[var(--muted)]">
                        CIDR /
                        <input
                          type="number"
                          min={8}
                          max={32}
                          value={selectedDevice.cidr}
                          onChange={(e) => handleUpdateDevice({ cidr: Number(e.target.value) })}
                          className="mt-1 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 py-1.5 text-[12px] font-bold text-[var(--ink)]"
                        />
                      </label>
                    </div>
                    <label className="block text-[10.5px] font-bold text-[var(--muted)]">
                      Default Gateway
                      <input
                        type="text"
                        value={selectedDevice.gateway}
                        onChange={(e) => handleUpdateDevice({ gateway: e.target.value })}
                        placeholder="e.g. 192.168.10.1"
                        className="mt-1 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 py-1.5 text-[12px] font-bold text-[var(--ink)]"
                      />
                    </label>
                  </>
                )}

                <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-2.5 text-[11px]">
                  <div className="text-[var(--muted)]">Hardware MAC Address</div>
                  <div className="font-bold text-[var(--ink)]">{selectedDevice.mac}</div>
                  {selectedDevice.secondaryIp && (
                    <div className="mt-1.5 pt-1.5 border-t border-[var(--line)]">
                      <div className="text-[var(--muted)]">Secondary Interface (eth1)</div>
                      <div className="font-bold text-[var(--ink)]">
                        {selectedDevice.secondaryIp}/{selectedDevice.secondaryCidr} ({selectedDevice.secondaryMac})
                      </div>
                    </div>
                  )}
                </div>

                {/* Learned Switch CAM Table */}
                {selectedDevice.kind === 'switch' && (
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[var(--ink)]">
                      <span>Learned CAM MAC Table</span>
                      <span className="text-[var(--muted)]">{selectedDevice.macTable.length} entries</span>
                    </div>
                    {selectedDevice.macTable.length === 0 ? (
                      <p className="text-[11px] text-[var(--muted)]">
                        Empty — send a packet across this switch to observe MAC learning.
                      </p>
                    ) : (
                      selectedDevice.macTable.map((m, i) => (
                        <div key={i} className="flex justify-between text-[11px] border-t border-[var(--line-soft)] pt-1">
                          <span className="font-bold text-[var(--ink)]">{m.mac}</span>
                          <span className="text-[var(--muted)]">
                            {m.portId} · V{m.vlan}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Learned ARP Cache */}
                {selectedDevice.kind !== 'switch' && (
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[var(--ink)]">
                      <span>ARP Cache</span>
                      <span className="text-[var(--muted)]">{selectedDevice.arpTable.length} entries</span>
                    </div>
                    {selectedDevice.arpTable.length === 0 ? (
                      <p className="text-[11px] text-[var(--muted)]">
                        Empty — run Send Packet or `ping` to trigger ARP resolution.
                      </p>
                    ) : (
                      selectedDevice.arpTable.map((a, i) => (
                        <div key={i} className="flex justify-between text-[11px] border-t border-[var(--line-soft)] pt-1">
                          <span className="font-bold text-[var(--ink)]">{a.ip}</span>
                          <span className="text-[var(--muted)]">{a.mac}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Firewall Rules */}
                {selectedDevice.firewallRules && (
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                    <div className="text-[11px] font-bold text-[var(--ink)]">Firewall Policy Rules</div>
                    {selectedDevice.firewallRules.map((r) => (
                      <div key={r.id} className="flex items-center justify-between text-[11px] border-t border-[var(--line-soft)] pt-1">
                        <span className="font-bold" style={{ color: r.action === 'allow' ? 'var(--green-ink)' : 'var(--coral-ink)' }}>
                          {r.action.toUpperCase()} {r.protocol}{r.port ? `/${r.port}` : ''}
                        </span>
                        <span className="text-[var(--muted)] truncate ml-2">{r.note}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[12px] text-[var(--muted)]">Select any node or link on the canvas.</p>
            )}
          </div>
        )}

        {/* Tab 2: Hop-by-Hop Packet Trace */}
        {panelTab === 'trace' && (
          <div className="nl-scroll flex-1 overflow-y-auto pt-3 pr-1 space-y-2.5">
            {!simResult ? (
              <div className="rounded-xl border border-dashed border-[var(--line-strong)] p-5 text-center text-[12px] text-[var(--muted)]">
                Click <strong>Send Packet</strong> below the canvas to simulate L2 switching, ARP resolution, L3 Longest Prefix Match routing, and firewall inspection.
              </div>
            ) : (
              <>
                <div
                  className="flex items-start gap-2 rounded-xl border p-3 text-[12px] font-bold"
                  style={{
                    backgroundColor: simResult.delivered ? 'var(--green)' : 'var(--coral)',
                    borderColor: 'var(--ink)',
                    color: simResult.delivered ? 'var(--green-ink)' : 'var(--coral-ink)',
                  }}
                >
                  {simResult.delivered ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{simResult.reason}</span>
                </div>

                {simResult.hops.map((hop) => (
                  <div
                    key={hop.step}
                    className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-extrabold text-[var(--ink)]">
                        #{hop.step} {hop.deviceName}
                      </span>
                      <span className="rounded bg-[var(--paper)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--muted)]">
                        {hop.action} · TTL {hop.ttl}
                      </span>
                    </div>
                    <div className="text-[11.5px] font-bold text-[var(--ink)]">{hop.summary}</div>
                    <div className="text-[11px] text-[var(--muted)]">{hop.detail}</div>
                    <div className="mt-1 rounded bg-[var(--paper)] p-1.5 text-[10px] text-[var(--ink-2)] space-y-0.5">
                      <div><strong>L2:</strong> {hop.l2Header}</div>
                      <div><strong>L3:</strong> {hop.l3Header}</div>
                      <div><strong>L4:</strong> {hop.l4Header}</div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* Tab 3: Simulated Educational Network Terminal */}
        {panelTab === 'terminal' && (
          <div className="flex flex-1 min-h-0 flex-col pt-3">
            <div className="mb-2 flex flex-wrap gap-1">
              {['ping 10.0.2.10', 'traceroute 10.0.2.10', 'dig web.corp.local', 'ip route', 'arp -a', 'curl web.corp.local'].map(
                (cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => handleRunTerminal(cmd)}
                    className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
                  >
                    {cmd}
                  </button>
                )
              )}
            </div>

            <div
              data-testid="netlab-terminal-output"
              className="nl-scroll flex-1 overflow-y-auto rounded-xl border border-[var(--ink)] bg-[#1d1b18] p-3 text-[11.5px] leading-relaxed text-[#efe6d6] space-y-0.5"
            >
              {termLines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.startsWith('netlab@')
                      ? 'text-[#b2d491] font-bold pt-1'
                      : line.includes('100% packet loss') || line.includes('Blocked') || line.includes('cannot resolve')
                        ? 'text-[#f4a296]'
                        : 'text-[#efe6d6]'
                  }
                >
                  {line}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRunTerminal();
              }}
              className="mt-2 flex items-center gap-1.5"
            >
              <div className="flex flex-1 items-center gap-1.5 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2.5 py-1.5">
                <Terminal className="h-3.5 w-3.5 text-[var(--muted)] shrink-0" />
                <input
                  type="text"
                  value={termInput}
                  onChange={(e) => setTermInput(e.target.value)}
                  placeholder="Type ping, traceroute, dig, ip addr, arp…"
                  aria-label="Simulated network terminal command"
                  className="w-full bg-transparent text-[12px] font-semibold text-[var(--ink)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="nl-btn-pop-sm rounded-lg px-3 py-1.5 text-[11.5px] font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
              >
                Run
              </button>
              <button
                type="button"
                aria-label="Clear terminal"
                onClick={() => setTermLines([])}
                className="nl-btn-ghost rounded-lg p-1.5 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
};
