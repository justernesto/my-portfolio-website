'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

// Load the exact two scripts used on GitHub Pages. Neither requires a DOM or network.
global.window = {};
require('../network-model.js');
require('../network-diagnostics.js');
const { devices, byId, findHost, scenarios, trace } = window.PortfolioNetworkModel;
const { diagnose } = window.PortfolioDiagnostics;

function run(input, scenario = 'healthy', from = 'west-workstation') {
  const [verb, ...args] = input.split(' ');
  return diagnose(verb, args, { from, to: 'dc-app', scenario });
}

test('each device has unique, interchangeable names and addresses', () => {
  for (const device of devices) {
    for (const key of [device.host, device.id, device.ip, device.fqdn.toUpperCase() + '.']) {
      assert.equal(findHost(key), device);
    }
  }
});

test('diagnostics follow the same graph as the map for every endpoint pair and scenario', () => {
  for (const { id: scenario } of scenarios) {
    for (const { id: from } of devices) {
      const hasDns = Boolean(trace(from, 'dc-dns', scenario));
      for (const host of devices) {
        const state = { from, to: host.id, scenario };
        const path = trace(from, host.id, scenario);
        for (const verb of ['ping', 'traceroute', 'nslookup']) {
          for (const input of [[host.ip], [host.host], [host.fqdn], []]) {
            const lookup = verb === 'nslookup';
            const needsDns = lookup || (input.length > 0 && input[0] !== host.ip);
            const response = diagnose(verb, input, state);
            const failedDns = needsDns && !hasDns;
            const message = [scenario, from, verb, input[0] || host.id].join(' ');
            assert.equal(response.failed, failedDns || (!lookup && !path), message);
            assert.equal(response.target, host.id, message);
            assert.equal(response.route.to, lookup || failedDns ? 'dc-dns' : host.id, message);
            assert.doesNotMatch(response.text, /NaN|undefined|Infinity/, message);
            if (verb === 'traceroute' && !response.failed) {
              const hops = response.text.split('\n').slice(2, -1).map(line => line.trim().split(/\s+/)[1]);
              assert.deepEqual(hops, path.slice(1).map(id => byId.get(id).host), message);
            }
          }
        }
      }
    }
  }
});

test('WAN and core failures reroute traffic through different devices', () => {
  assert.match(run('traceroute app').text, /wan-primary/);
  assert.match(run('traceroute app', 'wan-failover').text, /wan-backup/);
  assert.match(run('traceroute app', 'dc-core-down').text, /core-b/);
});

test('East Branch isolation retains local traffic and stops remote traces at the edge', () => {
  const east = command => run(command, 'east-isolated', 'east-workstation');
  assert.match(east('ping 10.30.0.4').text, /4 received, 0% packet loss/);
  assert.match(east('ping 10.40.0.20').text, /0 received, 100% packet loss/);
  const report = east('traceroute 10.40.0.20').text;
  assert.match(report, /east-edge[\s\S]*Unreachable/);
  assert.doesNotMatch(report, /Reached app|dc-edge/);
});

test('DNS supports forward and reverse lookups and a working numeric retry', () => {
  assert.match(run('nslookup app').text, /app\.lab\.test\s+A\s+10\.40\.0\.20/);
  assert.match(run('nslookup 10.40.0.20').text, /PTR\s+app\.lab\.test/);
  assert.match(run('nslookup missing.lab.test').text, /NXDOMAIN/);
  assert.match(run('nslookup 10.99.0.1').text, /No PTR record/);
  const query = run('ping -c 2 app', 'dns-down');
  assert.match(query.text, /DNS query timed out/);
  assert.equal(query.retry, 'ping -c 2 10.40.0.20');
  assert.match(run(query.retry, 'dns-down').text, /2 sent, 2 received/);
});

test('malformed requests and unknown targets fail without returning a successful route', () => {
  for (const input of ['ping -c', 'ping -n 6 app', 'ping -c 0 app', 'ping 300.0.0.1',
    'ping 192.0.2.1', 'traceroute https://example.test/', 'nslookup app extra']) {
    assert.equal(run(input).failed, true, input);
  }
});
