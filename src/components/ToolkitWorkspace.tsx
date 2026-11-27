import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Binary,
  Layers,
  BookOpen,
  Plus,
  Trash2,
  Search,
} from 'lucide-react';
import {
  VlsmRequirement,
  analyzeIpv6,
  calculateSubnet,
  calculateVlsm,
} from '../engine/subnetting';
import {
  HeaderFieldDef,
  PACKET_SPECS,
  PROTOCOL_CATALOG,
} from '../data/protocolsAndPackets';

type ToolTab = 'subnet' | 'ipconv' | 'packets' | 'protocols';

const TONE_BG: Record<HeaderFieldDef['tone'], string> = {
  green: 'var(--green)',
  violet: 'var(--violet)',
  amber: 'var(--amber)',
  blue: 'var(--blue)',
  coral: 'var(--coral)',
  neutral: 'var(--paper)',
};

export const ToolkitWorkspace: React.FC = () => {
  const [tab, setTab] = useState<ToolTab>('subnet');

  // Subnetting & VLSM State
  const [ipInput, setIpInput] = useState('192.168.10.45');
  const [cidr, setCidr] = useState(26);
  const [vlsmBaseIp, setVlsmBaseIp] = useState('192.168.100.0');
  const [vlsmBaseCidr, setVlsmBaseCidr] = useState(24);
  const [vlsmReqs, setVlsmReqs] = useState<VlsmRequirement[]>([
    { id: 'v1', name: 'Engineering', hostsNeeded: 100 },
    { id: 'v2', name: 'Sales & Ops', hostsNeeded: 50 },
    { id: 'v3', name: 'DMZ Servers', hostsNeeded: 12 },
    { id: 'v4', name: 'Router Link', hostsNeeded: 2 },
  ]);

  // IPv4/IPv6 & Binary Playground State
  const [ipv6Input, setIpv6Input] = useState('2001:0db8:0000:0000:0000:ff00:0042:8329/64');
  const [octetBits, setOctetBits] = useState<number[]>([1, 1, 0, 0, 0, 0, 0, 0]); // 192

  // Packet Visualizer State
  const [packetSpecId, setPacketSpecId] = useState<string>(PACKET_SPECS[1].id); // IPv4 default
  const activePacketSpec = PACKET_SPECS.find((p) => p.id === packetSpecId) ?? PACKET_SPECS[0];
  const [selectedFieldId, setSelectedFieldId] = useState<string>(activePacketSpec.fields[0].id);

  // Protocol Explorer State
  const [protoQuery, setProtoQuery] = useState('');
  const [protoLayerFilter, setProtoLayerFilter] = useState('ALL');

  const subnet = useMemo(() => calculateSubnet(ipInput, cidr), [ipInput, cidr]);
  const vlsm = useMemo(
    () => calculateVlsm(vlsmBaseIp, vlsmBaseCidr, vlsmReqs),
    [vlsmBaseIp, vlsmBaseCidr, vlsmReqs]
  );
  const ipv6 = useMemo(() => analyzeIpv6(ipv6Input), [ipv6Input]);

  const octetDecimal = octetBits.reduce((acc, bit, idx) => acc + bit * Math.pow(2, 7 - idx), 0);

  const selectedField =
    activePacketSpec.fields.find((f) => f.id === selectedFieldId) ?? activePacketSpec.fields[0];

  const packetRows = useMemo(() => {
    const grouped = new Map<number, HeaderFieldDef[]>();
    for (const f of activePacketSpec.fields) {
      const arr = grouped.get(f.row) ?? [];
      arr.push(f);
      grouped.set(f.row, arr);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0] - b[0]);
  }, [activePacketSpec]);

  const filteredProtocols = useMemo(() => {
    const q = protoQuery.trim().toLowerCase();
    return PROTOCOL_CATALOG.filter((p) => {
      const matchLayer = protoLayerFilter === 'ALL' || p.layer.startsWith(protoLayerFilter);
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.ports.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q);
      return matchLayer && matchQ;
    });
  }, [protoQuery, protoLayerFilter]);

  return (
    <div className="flex flex-1 min-w-0 flex-col p-2.5 sm:p-3 lg:h-full lg:overflow-hidden">
      <section aria-label="Networking toolkit" className="nl-sheet flex flex-1 min-w-0 flex-col p-4 sm:p-5 overflow-hidden">
        {/* Header + Sub-Tool Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[var(--line)] shrink-0">
          <div>
            <div className="text-[11px] font-semibold text-[var(--muted)]">
              Networking Toolkit &amp; Reference Workbench
            </div>
            <h1 className="text-[22px] font-extrabold text-[var(--ink)] leading-tight">
              Calculators, Packet Headers &amp; Protocols
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'subnet', label: 'Subnet & VLSM', icon: Calculator },
              { id: 'ipconv', label: 'IPv4 / IPv6 Binary', icon: Binary },
              { id: 'packets', label: 'Packet Visualizer', icon: Layers },
              { id: 'protocols', label: 'Protocol Explorer', icon: BookOpen },
            ] as const).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={
                    active
                      ? 'nl-btn-pop-sm flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold cursor-pointer'
                      : 'nl-btn-ghost flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold cursor-pointer'
                  }
                  style={
                    active
                      ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' }
                      : undefined
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tool Content */}
        <div className="nl-scroll flex-1 overflow-y-auto pt-4 pr-1 space-y-5">
          {/* 1. SUBNETTING & VLSM CALCULATOR */}
          {tab === 'subnet' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              {/* Left: IPv4 CIDR Calculator */}
              <section className="xl:col-span-7 nl-card p-4 space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="flex-1 min-w-[180px] text-[11px] font-bold text-[var(--muted)]">
                    IPv4 Address
                    <input
                      type="text"
                      value={ipInput}
                      onChange={(e) => setIpInput(e.target.value)}
                      aria-label="IPv4 Address"
                      className="mt-1 h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-3 text-[14px] font-bold text-[var(--ink)]"
                    />
                  </label>
                  <label className="w-[140px] text-[11px] font-bold text-[var(--muted)]">
                    CIDR Prefix (/{cidr})
                    <input
                      type="number"
                      min={0}
                      max={32}
                      value={cidr}
                      onChange={(e) => setCidr(Math.min(32, Math.max(0, Number(e.target.value))))}
                      aria-label="CIDR Prefix"
                      className="mt-1 h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-3 text-[14px] font-bold text-[var(--ink)]"
                    />
                  </label>
                </div>

                <div>
                  <div className="flex justify-between text-[10.5px] text-[var(--muted)] mb-1">
                    <span>/8 (16.7M)</span>
                    <span>/16 (65k)</span>
                    <span>/24 (254)</span>
                    <span>/26 (62)</span>
                    <span>/30 (2)</span>
                    <span>/32 (1)</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={32}
                    value={cidr}
                    aria-label="CIDR Prefix Slider"
                    onChange={(e) => setCidr(Number(e.target.value))}
                    className="w-full accent-[var(--ink)] cursor-pointer"
                  />
                </div>

                {!subnet.valid ? (
                  <div
                    role="alert"
                    className="rounded-xl border p-3 text-[12px] font-bold"
                    style={{ backgroundColor: 'var(--coral)', color: 'var(--coral-ink)', borderColor: 'var(--ink)' }}
                  >
                    {subnet.error}
                  </div>
                ) : (
                  <>
                    {/* Key Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: 'Network Address', value: `${subnet.networkAddress}/${subnet.cidr}`, bg: 'var(--violet)' },
                        { label: 'Broadcast Address', value: subnet.broadcastAddress, bg: 'var(--amber)' },
                        { label: 'Subnet Mask', value: subnet.subnetMask, bg: 'var(--surface-elevated)' },
                        { label: 'Wildcard Mask', value: subnet.wildcardMask, bg: 'var(--surface-elevated)' },
                        { label: 'First Usable IP', value: subnet.firstUsable, bg: 'var(--green)' },
                        { label: 'Last Usable IP', value: subnet.lastUsable, bg: 'var(--green)' },
                        { label: 'Usable Hosts', value: subnet.usableHosts.toLocaleString(), bg: 'var(--surface-elevated)' },
                        { label: 'Total Addresses', value: subnet.totalAddresses.toLocaleString(), bg: 'var(--surface-elevated)' },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-lg border border-[var(--line)] p-2.5"
                          style={{ backgroundColor: item.bg }}
                        >
                          <div className="text-[10px] font-bold uppercase text-[var(--muted)]">
                            {item.label}
                          </div>
                          <div className="mt-0.5 text-[13px] font-extrabold text-[var(--ink)] break-all">
                            {item.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 32-Bit Visual Binary Strip */}
                    <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold">
                        <span className="text-[var(--ink)]">32-Bit Network vs Host Boundary</span>
                        <span className="text-[var(--muted)]">
                          {subnet.cidr} Network Bits · {32 - subnet.cidr} Host Bits · {subnet.addressScope}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                        {subnet.ipBinary.split('.').map((octetStr, octIdx) => (
                          <div
                            key={octIdx}
                            className="rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-1.5 space-y-1"
                          >
                            <div className="flex items-center justify-between text-[9.5px] font-bold text-[var(--muted)]">
                              <span>Octet {octIdx + 1}</span>
                              <span>{parseInt(octetStr, 2)}</span>
                            </div>
                            <div className="grid grid-cols-8 gap-0.5">
                              {octetStr.split('').map((bit, bitInOct) => {
                                const globalIdx = octIdx * 8 + bitInOct;
                                return (
                                  <span
                                    key={globalIdx}
                                    className="inline-flex h-5 items-center justify-center rounded border text-[10px] font-bold"
                                    style={{
                                      backgroundColor:
                                        globalIdx < subnet.cidr ? 'var(--violet)' : 'var(--green)',
                                      borderColor: 'var(--ink)',
                                      color: 'var(--ink)',
                                    }}
                                  >
                                    {bit}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        Mask Binary: <code className="text-[var(--ink)]">{subnet.maskBinary}</code> · Hex:{' '}
                        <code className="text-[var(--ink)]">{subnet.ipHex}</code>
                      </div>
                    </div>

                    {/* Step-by-step calculation breakdown */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                        Step-by-Step Calculation
                      </div>
                      {subnet.steps.map((st) => (
                        <div
                          key={st.title}
                          className="rounded-lg border border-[var(--line-soft)] bg-[var(--surface-elevated)] px-3 py-2 text-[11.5px]"
                        >
                          <div className="font-bold text-[var(--ink)]">{st.title}</div>
                          <div className="text-[var(--muted)] mt-0.5">{st.detail}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>

              {/* Right: VLSM Subnet Allocator */}
              <section className="xl:col-span-5 nl-card p-4 space-y-3">
                <div>
                  <h2 className="text-[15px] font-extrabold text-[var(--ink)]">
                    VLSM Subnet Allocator
                  </h2>
                  <p className="text-[11.5px] text-[var(--muted)]">
                    Automatically sorts largest-first and carves aligned non-overlapping subnets.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="col-span-2 text-[10.5px] font-bold text-[var(--muted)]">
                    Parent Block IP
                    <input
                      type="text"
                      value={vlsmBaseIp}
                      onChange={(e) => setVlsmBaseIp(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2.5 text-[12px] font-bold text-[var(--ink)]"
                    />
                  </label>
                  <label className="text-[10.5px] font-bold text-[var(--muted)]">
                    Prefix /
                    <input
                      type="number"
                      min={8}
                      max={30}
                      value={vlsmBaseCidr}
                      onChange={(e) => setVlsmBaseCidr(Number(e.target.value))}
                      className="mt-1 h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2.5 text-[12px] font-bold text-[var(--ink)]"
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[var(--muted)]">
                    <span>Department Host Requirements</span>
                    <button
                      type="button"
                      onClick={() =>
                        setVlsmReqs((prev) => [
                          ...prev,
                          { id: `v-${Date.now()}`, name: `Subnet ${prev.length + 1}`, hostsNeeded: 14 },
                        ])
                      }
                      className="flex items-center gap-1 font-bold text-[var(--ink)] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3 w-3" /> Add Subnet
                    </button>
                  </div>
                  {vlsmReqs.map((r) => (
                    <div key={r.id} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={r.name}
                        aria-label="Subnet name"
                        onChange={(e) =>
                          setVlsmReqs((prev) =>
                            prev.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x))
                          )
                        }
                        className="flex-1 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--ink)]"
                      />
                      <input
                        type="number"
                        min={1}
                        max={65534}
                        value={r.hostsNeeded}
                        aria-label={`Hosts needed for ${r.name}`}
                        onChange={(e) =>
                          setVlsmReqs((prev) =>
                            prev.map((x) =>
                              x.id === r.id ? { ...x, hostsNeeded: Math.max(1, Number(e.target.value)) } : x
                            )
                          )
                        }
                        className="w-20 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-2 py-1.5 text-[12px] font-bold text-[var(--ink)]"
                      />
                      <button
                        type="button"
                        aria-label={`Remove ${r.name}`}
                        onClick={() => setVlsmReqs((prev) => prev.filter((x) => x.id !== r.id))}
                        className="rounded-md p-1.5 text-[var(--muted)] hover:text-[var(--coral-ink)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {!vlsm.valid ? (
                  <div
                    className="rounded-xl border p-3 text-[11.5px] font-bold"
                    style={{ backgroundColor: 'var(--coral)', color: 'var(--coral-ink)', borderColor: 'var(--ink)' }}
                  >
                    {vlsm.error}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {/* Address Space Bar */}
                    <div>
                      <div className="flex justify-between text-[10.5px] text-[var(--muted)] mb-1">
                        <span>Used: {vlsm.usedSpace} / {vlsm.totalSpace} IPs</span>
                        <span>Free: {vlsm.remainingSpace} IPs</span>
                      </div>
                      <div className="flex h-3 w-full overflow-hidden rounded-full border border-[var(--ink)] bg-[var(--paper)]">
                        {vlsm.allocations.map((a, idx) => {
                          const colors = ['var(--green)', 'var(--violet)', 'var(--amber)', 'var(--blue)', 'var(--coral)'];
                          return (
                            <div
                              key={a.id}
                              title={`${a.name}: ${a.networkAddress}/${a.allocatedCidr}`}
                              style={{
                                width: `${(a.totalAddresses / vlsm.totalSpace) * 100}%`,
                                backgroundColor: colors[idx % colors.length],
                              }}
                              className="h-full border-r border-[var(--ink)] last:border-r-0"
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {vlsm.allocations.map((a) => (
                        <div
                          key={a.id}
                          className="rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-2.5 text-[11.5px]"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[var(--ink)]">
                              {a.name} ({a.hostsNeeded} req → {a.usableHosts} cap)
                            </span>
                            <span
                              className="rounded border border-[var(--ink)] px-1.5 py-0.5 text-[10.5px] font-bold"
                              style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
                            >
                              {a.networkAddress}/{a.allocatedCidr}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-[var(--muted)]">
                            Range: {a.firstUsable} – {a.lastUsable} · Bcast: {a.broadcastAddress} · Eff:{' '}
                            {a.utilizationPct}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 2. IPv4/IPv6 & BINARY PLAYGROUND */}
          {tab === 'ipconv' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* IPv6 Analyzer */}
              <section className="nl-card p-4 space-y-3">
                <h2 className="text-[16px] font-extrabold text-[var(--ink)]">
                  IPv6 RFC 5952 Analyzer &amp; Compressor
                </h2>
                <label className="block text-[11px] font-bold text-[var(--muted)]">
                  IPv6 Address / Prefix
                  <input
                    type="text"
                    value={ipv6Input}
                    onChange={(e) => setIpv6Input(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-3 text-[13px] font-bold text-[var(--ink)]"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    '2001:0db8:0000:0000:0000:ff00:0042:8329/64',
                    'fe80::1/64',
                    'fc00:0001::abcd/48',
                    'ff02::1/128',
                    '::1/128',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setIpv6Input(sample)}
                      className="rounded-md border border-[var(--line-strong)] bg-[var(--paper)] px-2 py-1 text-[10.5px] font-bold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>

                {!ipv6.valid ? (
                  <div
                    className="rounded-lg border p-3 text-[12px] font-bold"
                    style={{ backgroundColor: 'var(--coral)', color: 'var(--coral-ink)' }}
                  >
                    {ipv6.error}
                  </div>
                ) : (
                  <dl className="space-y-2 text-[12px]">
                    <div className="rounded-lg border border-[var(--line)] bg-[var(--green-tile)] p-2.5">
                      <dt className="text-[10px] uppercase font-bold text-[var(--muted)]">Canonical Compressed (RFC 5952)</dt>
                      <dd className="text-[14px] font-extrabold text-[var(--ink)]">{ipv6.compressed}/{ipv6.prefixLength}</dd>
                    </div>
                    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-2.5">
                      <dt className="text-[10px] uppercase font-bold text-[var(--muted)]">Full 128-Bit Expanded</dt>
                      <dd className="font-bold text-[var(--ink)] break-all">{ipv6.expanded}</dd>
                    </div>
                    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-2.5">
                      <dt className="text-[10px] uppercase font-bold text-[var(--muted)]">Address Scope &amp; Type</dt>
                      <dd className="font-bold text-[var(--violet-ink)]">{ipv6.addressType}</dd>
                    </div>
                    <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-2.5">
                      <dt className="text-[10px] uppercase font-bold text-[var(--muted)]">Leading 32 Bits (Binary)</dt>
                      <dd className="font-bold text-[var(--ink)]">{ipv6.binaryPrefix}</dd>
                    </div>
                  </dl>
                )}
              </section>

              {/* Interactive 8-Bit Octet Toggle Sandbox */}
              <section className="nl-card p-4 space-y-4">
                <div>
                  <h2 className="text-[16px] font-extrabold text-[var(--ink)]">
                    Interactive 8-Bit Binary Octet Trainer
                  </h2>
                  <p className="text-[11.5px] text-[var(--muted)]">
                    Click any bit below to toggle between 0 and 1 and see how IPv4 octets sum powers of two.
                  </p>
                </div>

                <div className="grid grid-cols-8 gap-1.5">
                  {[128, 64, 32, 16, 8, 4, 2, 1].map((weight, idx) => {
                    const on = octetBits[idx] === 1;
                    return (
                      <button
                        key={weight}
                        type="button"
                        onClick={() =>
                          setOctetBits((prev) => prev.map((b, i) => (i === idx ? (b ? 0 : 1) : b)))
                        }
                        className="nl-btn-pop-sm flex flex-col items-center rounded-lg py-2.5 cursor-pointer"
                        style={{
                          backgroundColor: on ? 'var(--green)' : 'var(--surface-elevated)',
                          color: on ? 'var(--green-ink)' : 'var(--muted)',
                        }}
                      >
                        <span className="text-[10px] font-semibold opacity-75">{weight}</span>
                        <span className="mt-1 text-[18px] font-extrabold">{octetBits[idx]}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--violet-tile)] p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-[var(--muted)]">Decimal</div>
                    <div className="text-[24px] font-extrabold text-[var(--ink)]">{octetDecimal}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-[var(--muted)]">Hexadecimal</div>
                    <div className="text-[24px] font-extrabold text-[var(--ink)]">
                      0x{octetDecimal.toString(16).toUpperCase().padStart(2, '0')}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-[var(--muted)]">Binary</div>
                    <div className="text-[16px] mt-1.5 font-extrabold text-[var(--ink)]">
                      {octetBits.join('')}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Mask /25 (128)', bits: [1, 0, 0, 0, 0, 0, 0, 0] },
                    { label: 'Mask /26 (192)', bits: [1, 1, 0, 0, 0, 0, 0, 0] },
                    { label: 'Mask /27 (224)', bits: [1, 1, 1, 0, 0, 0, 0, 0] },
                    { label: 'Mask /28 (240)', bits: [1, 1, 1, 1, 0, 0, 0, 0] },
                    { label: 'Mask /30 (252)', bits: [1, 1, 1, 1, 1, 1, 0, 0] },
                    { label: 'All 1s (255)', bits: [1, 1, 1, 1, 1, 1, 1, 1] },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setOctetBits(preset.bits)}
                      className="rounded-md border border-[var(--line-strong)] bg-[var(--paper)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* 3. INTERACTIVE PACKET HEADER VISUALIZER */}
          {tab === 'packets' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {PACKET_SPECS.map((spec) => {
                  const active = spec.id === activePacketSpec.id;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => {
                        setPacketSpecId(spec.id);
                        setSelectedFieldId(spec.fields[0].id);
                      }}
                      className={
                        active
                          ? 'nl-btn-pop-sm rounded-lg px-3 py-1.5 text-[12px] font-bold cursor-pointer'
                          : 'nl-btn-ghost rounded-lg px-3 py-1.5 text-[12px] font-semibold cursor-pointer'
                      }
                      style={
                        active ? { backgroundColor: 'var(--violet)', color: 'var(--violet-ink)' } : undefined
                      }
                    >
                      {spec.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                <div className="xl:col-span-8 nl-card p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[16px] font-extrabold text-[var(--ink)]">
                        {activePacketSpec.name} ({activePacketSpec.rfc})
                      </h2>
                      <p className="text-[11.5px] text-[var(--muted)]">{activePacketSpec.summary}</p>
                    </div>
                    <span className="rounded-md border border-[var(--line-strong)] bg-[var(--paper)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)]">
                      {activePacketSpec.headerSize}
                    </span>
                  </div>

                  {/* 32-Bit Ruler */}
                  <div className="grid grid-cols-4 text-[10px] font-bold text-[var(--muted)] px-1">
                    <span>Bit 0</span>
                    <span>Bit 8</span>
                    <span>Bit 16</span>
                    <span className="text-right">Bit 31</span>
                  </div>

                  <div className="space-y-1.5">
                    {packetRows.map(([rowNum, fields]) => (
                      <div key={rowNum} className="grid grid-cols-32 gap-1">
                        {fields.map((f) => {
                          const isSel = f.id === selectedField.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setSelectedFieldId(f.id)}
                              style={{
                                gridColumn: `span ${f.bits} / span ${f.bits}`,
                                backgroundColor: TONE_BG[f.tone],
                                borderColor: isSel ? 'var(--ink)' : 'var(--line-strong)',
                              }}
                              className={`rounded-lg border-2 px-2 py-2.5 text-center transition-transform cursor-pointer ${
                                isSel ? 'scale-[1.01] shadow-md' : 'hover:border-[var(--ink)]'
                              }`}
                            >
                              <div className="text-[11.5px] font-extrabold text-[var(--ink)] truncate">
                                {f.name}
                              </div>
                              <div className="text-[9.5px] text-[var(--ink-2)]">{f.bits}b</div>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Selected Field Detail Card */}
                <div className="xl:col-span-4 nl-card p-4 space-y-3">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                    Selected Header Field · {selectedField.rfc}
                  </div>
                  <h3 className="text-[18px] font-extrabold text-[var(--ink)]">
                    {selectedField.name}
                  </h3>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3">
                    <div className="text-[10px] uppercase font-bold text-[var(--muted)]">
                      Wire Example
                    </div>
                    <div className="mt-0.5 text-[13px] font-extrabold text-[var(--ink)]">
                      {selectedField.example}
                    </div>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[var(--ink-2)]">
                    {selectedField.description}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 4. PROTOCOL EXPLORER & CHEATSHEETS */}
          {tab === 'protocols' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-1 min-w-[220px] items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-3 py-2">
                  <Search className="h-4 w-4 text-[var(--muted)]" />
                  <input
                    type="text"
                    value={protoQuery}
                    onChange={(e) => setProtoQuery(e.target.value)}
                    placeholder="Filter by protocol name, port (443, 53, 179), or keyword…"
                    className="w-full bg-transparent text-[12.5px] text-[var(--ink)] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {['ALL', 'L2', 'L3', 'L4', 'L6', 'L7'].map((lyr) => (
                    <button
                      key={lyr}
                      type="button"
                      onClick={() => setProtoLayerFilter(lyr)}
                      className={
                        protoLayerFilter === lyr
                          ? 'nl-btn-pop-sm rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer'
                          : 'nl-btn-ghost rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer'
                      }
                      style={
                        protoLayerFilter === lyr
                          ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' }
                          : undefined
                      }
                    >
                      {lyr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredProtocols.map((p) => (
                  <article key={p.id} className="nl-card p-3.5 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-extrabold text-[var(--ink)]">{p.name}</h3>
                        <span className="text-[10.5px] font-bold text-[var(--muted)]">
                          {p.layer} · {p.rfc}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-[var(--violet-ink)]">
                        {p.fullName} · {p.transport} {p.ports !== 'N/A' ? `· Port ${p.ports}` : ''}
                      </div>
                      <p className="text-[12px] leading-relaxed text-[var(--ink-2)]">{p.summary}</p>
                    </div>
                    <div className="space-y-1 border-t border-[var(--line-soft)] pt-2 text-[11px]">
                      <div className="rounded bg-[var(--paper)] px-2 py-1 font-bold text-[var(--ink)]">
                        {p.sequence}
                      </div>
                      <div className="text-[var(--muted)]">
                        <strong>Used in:</strong> {p.useCase}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
