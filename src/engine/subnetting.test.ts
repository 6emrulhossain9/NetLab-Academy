import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSubnet,
  calculateVlsm,
  analyzeIpv6,
  isIpInSubnet,
} from './subnetting';

test('IPv4 /26 CIDR subnet calculation accuracy', () => {
  const res = calculateSubnet('10.20.30.40', 26);
  assert.equal(res.valid, true);
  assert.equal(res.subnetMask, '255.255.255.192');
  assert.equal(res.wildcardMask, '0.0.0.63');
  assert.equal(res.networkAddress, '10.20.30.0');
  assert.equal(res.broadcastAddress, '10.20.30.63');
  assert.equal(res.firstUsable, '10.20.30.1');
  assert.equal(res.lastUsable, '10.20.30.62');
  assert.equal(res.totalAddresses, 64);
  assert.equal(res.usableHosts, 62);
  assert.match(res.addressScope, /Private RFC 1918/);
});

test('IPv4 /31 RFC 3021 and /32 host route edge cases', () => {
  const p2p = calculateSubnet('172.16.0.0', 31);
  assert.equal(p2p.valid, true);
  assert.equal(p2p.usableHosts, 2);
  assert.equal(p2p.firstUsable, '172.16.0.0');
  assert.equal(p2p.lastUsable, '172.16.0.1');

  const host = calculateSubnet('127.0.0.1', 32);
  assert.equal(host.valid, true);
  assert.equal(host.usableHosts, 1);
  assert.match(host.addressScope, /Loopback/);
});

test('Invalid IPv4 and CIDR inputs fail cleanly', () => {
  assert.equal(calculateSubnet('256.1.1.1', 24).valid, false);
  assert.equal(calculateSubnet('192.168.1.1', 33).valid, false);
  assert.equal(calculateSubnet('not-an-ip', 24).valid, false);
});

test('VLSM allocates largest subnet first without overlap', () => {
  const vlsm = calculateVlsm('192.168.100.0', 24, [
    { id: '1', name: 'DMZ', hostsNeeded: 10 },
    { id: '2', name: 'Engineering', hostsNeeded: 100 },
    { id: '3', name: 'Sales', hostsNeeded: 50 },
  ]);
  assert.equal(vlsm.valid, true);
  assert.equal(vlsm.allocations.length, 3);
  assert.equal(vlsm.allocations[0].name, 'Engineering');
  assert.equal(vlsm.allocations[0].allocatedCidr, 25);
  assert.equal(vlsm.allocations[0].networkAddress, '192.168.100.0');
  assert.equal(vlsm.allocations[1].name, 'Sales');
  assert.equal(vlsm.allocations[1].allocatedCidr, 26);
  assert.equal(vlsm.allocations[1].networkAddress, '192.168.100.128');
  assert.equal(vlsm.allocations[2].name, 'DMZ');
  assert.equal(vlsm.allocations[2].allocatedCidr, 28);
  assert.equal(vlsm.allocations[2].networkAddress, '192.168.100.192');
});

test('VLSM detects address space exhaustion', () => {
  const vlsm = calculateVlsm('192.168.1.0', 26, [
    { id: '1', name: 'Huge LAN', hostsNeeded: 100 },
  ]);
  assert.equal(vlsm.valid, false);
  assert.match(vlsm.error ?? '', /exhausted/i);
});

test('IPv6 RFC 5952 expansion, compression, and classification', () => {
  const doc = analyzeIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329/64');
  assert.equal(doc.valid, true);
  assert.equal(doc.compressed, '2001:db8::ff00:42:8329');
  assert.match(doc.addressType, /Documentation/i);

  const linkLocal = analyzeIpv6('fe80::1/64');
  assert.equal(linkLocal.valid, true);
  assert.equal(linkLocal.expanded, 'fe80:0000:0000:0000:0000:0000:0000:0001');
  assert.match(linkLocal.addressType, /Link-Local/i);

  assert.equal(isIpInSubnet('192.168.10.42', '192.168.10.0', 24), true);
  assert.equal(isIpInSubnet('192.168.11.42', '192.168.10.0', 24), false);
});
