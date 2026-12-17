(() => {
  'use strict';

  const { byId, findHost, links, scenarios, trace } = window.PortfolioNetworkModel;
  const resolver = byId.get('dc-dns');

  // Fictional round-trip costs in milliseconds. Backup WAN circuits are slower
  // than primary circuits, while a redundant core link stays on the local LAN.
  function linkCost(link) {
    if (link.kind === 'primary') return 8;
    if (link.kind === 'backup') {
      const wan = byId.get(link.from).kind === 'wan' || byId.get(link.to).kind === 'wan';
      return wan ? 19 : 0.7;
    }
    return { access: 0.4, backbone: 0.5, service: 0.3 }[link.kind];
  }

  const connections = new Map();
  for (const link of links) {
    connections.set(link.from + '/' + link.to, link);
    connections.set(link.to + '/' + link.from, link);
  }

  // Prefer a surviving route. On total loss, follow the healthy path only up
  // to the first failed edge or device to explain where the packet stopped.
  function inspectPath(route) {
    const { from, to, scenario } = route;
    const fault = scenarios.find(item => item.id === scenario);
    const path = trace(from, to, scenario);
    const nodes = path || trace(from, to);
    const hops = [];
    let rtt = 0;
    let failure = '';
    if (fault.failedDevices.includes(from)) failure = byId.get(from).name + ' is offline.';
    for (let i = 1; i < nodes.length && !failure; i++) {
      const link = connections.get(nodes[i - 1] + '/' + nodes[i]);
      const device = byId.get(nodes[i]);
      if (fault.failedLinks.includes(link.id)) {
        failure = fault.id === 'east-isolated'
          ? 'Both East Branch WAN circuits are down.'
          : 'No route from ' + byId.get(nodes[i - 1]).host + ' to ' + device.host + '.';
      } else if (fault.failedDevices.includes(device.id)) {
        failure = device.name + ' is offline.';
      } else {
        rtt += linkCost(link);
        hops.push({ device, rtt });
      }
    }
    return { hops, rtt, failure, reachable: Boolean(path) };
  }

  function echoReplies(host, path, count) {
    const lines = ['PING ' + host.host + ' (' + host.ip + ') · 56 data bytes'];
    const samples = [];
    for (let seq = 1; seq <= count; seq++) {
      if (!path.reachable) {
        lines.push('Request timeout for icmp_seq=' + seq);
        continue;
      }
      const sample = Math.max(0.1, path.rtt + [0, 0.2, 0.1, -0.1][(seq - 1) % 4]);
      samples.push(sample);
      lines.push('Reply from ' + host.ip + '  seq=' + seq + '  ' + sample.toFixed(1) + ' ms');
    }
    const loss = path.reachable ? 0 : 100;
    lines.push(count + ' sent, ' + samples.length + ' received, ' + loss + '% packet loss');
    if (samples.length) {
      const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
      const stats = [Math.min(...samples), average, Math.max(...samples)].map(value => value.toFixed(1));
      lines.push('RTT min/avg/max = ' + stats.join('/') + ' ms');
    } else {
      lines.push(path.failure);
    }
    return lines.join('\n');
  }

  function routeReport(host, path) {
    const lines = [
      'Route to ' + host.host + ' (' + host.ip + ')',
      'Hops include switches · Simulated RTT'
    ];
    for (const [index, { device, rtt }] of path.hops.entries()) {
      lines.push(String(index + 1).padStart(2) + ' ' + device.host.padEnd(13)
        + device.ip.padEnd(12) + rtt.toFixed(1).padStart(4) + ' ms');
    }
    if (!path.reachable) {
      lines.push(String(path.hops.length + 1).padStart(2) + '  * * *  Unreachable. ' + path.failure);
    } else if (!path.hops.length) {
      lines.push('Local device · 0 hops');
    } else {
      lines.push('Reached ' + host.host + ' in ' + path.hops.length + (path.hops.length === 1 ? ' hop.' : ' hops.'));
    }
    return lines.join('\n');
  }

  function queryDns(target, host, reverse, route) {
    const dnsRoute = { ...route, to: resolver.id };
    const path = inspectPath(dnsRoute);
    const header = 'Server: ' + resolver.fqdn + ' (' + resolver.ip + ')\n';
    const result = { route: dnsRoute, routeLabel: 'View DNS path', failed: true };
    if (!path.reachable) {
      return { ...result, text: header + 'DNS query timed out. ' + path.failure
        + ' Try a numeric IP to test connectivity.' };
    }
    if (!host) {
      const reason = reverse ? 'No PTR record for ' : 'NXDOMAIN · No lab record for ';
      return { ...result, text: header + reason + target + '. Type hosts to list devices.' };
    }
    const record = reverse ? host.ip + '  PTR  ' + host.fqdn : host.fqdn + '  A  ' + host.ip;
    return { ...result, text: header + record + '\nQuery time: ' + path.rtt.toFixed(1) + ' ms', failed: false };
  }

  function diagnose(verb, args, selection) {
    const lookup = verb === 'nslookup';
    const current = byId.get(selection.to);
    let count = 4;
    if (verb === 'ping' && ['-c', '-n'].includes(args[0])) {
      if (!/^[1-5]$/.test(args[1])) return { failed: true, text: 'Usage: ping -c 1–5 [host or IP]' };
      count = Number(args[1]);
      args = args.slice(2);
    }
    if (args.length > 1) return { failed: true, text: 'Usage: ' + verb + ' [host or IP]' };
    const target = args[0] || (lookup ? current.host : current.ip);
    const isIp = /^[0-9.]+$/.test(target);
    const validIp = target.split('.').length === 4 && target.split('.').every(part =>
      /^(0|[1-9][0-9]{0,2})$/.test(part) && Number(part) <= 255);
    if (isIp && !validIp) return { failed: true, text: 'Invalid IPv4 address. Try ' + current.ip + '.' };
    if (!target.replace(/[.]$/, '').split('.').every(label => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))) {
      return { failed: true, text: 'Enter a lab hostname or IPv4 address. Type hosts to see the list.' };
    }
    const host = findHost(target);
    if (lookup || !isIp) {
      const dns = queryDns(target, host, isIp, selection);
      if (lookup || dns.failed) {
        if (host) dns.target = host.id;
        if (!lookup && host && dns.failed) {
          const flags = verb === 'ping' && count !== 4 ? ' -c ' + count : '';
          dns.retry = verb + flags + ' ' + host.ip;
        }
        return dns;
      }
    }
    if (!host) return { failed: true, text: 'IP outside this simulation. Type hosts to list the lab addresses.' };
    const route = { ...selection, to: host.id };
    const path = inspectPath(route);
    return {
      target: host.id,
      route,
      routeLabel: path.reachable ? 'Watch route on map' : 'Inspect outage on map',
      failed: !path.reachable,
      text: verb === 'ping' ? echoReplies(host, path, count) : routeReport(host, path)
    };
  }

  window.PortfolioDiagnostics = { diagnose };
})();
