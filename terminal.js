(() => {
  'use strict';

  const terminal = document.querySelector('#terminal');
  const form = terminal.querySelector('form');
  const command = terminal.querySelector('input');
  const log = terminal.querySelector('[role="log"]');
  const quickCommands = terminal.querySelector('.commands');
  const launcher = document.querySelector('.screen-button');
  const model = window.PortfolioNetworkModel;
  const history = [];
  let position = 0;

  // Commands use local portfolio content and the same fictional network as the lab.
  function traceExample() {
    const preset = model.presets.find(item => item.id === 'west-app');
    const path = model.trace(preset.from, preset.to, 'wan-failover');
    const names = path.map(id => model.devices.find(device => device.id === id).name);
    return {
      text: 'Simulation · West Branch primary circuit down\n' + names.join(' → ')
        + '\nReached the app server via the backup WAN in ' + (path.length - 1) + ' hops.',
      links: [['Watch this trace in the lab', '#network-lab']]
    };
  }

  function responseFor(input) {
    switch (input) {
      case 'help':
        return { text: 'Try whoami, projects, trace, experience, skills, resume, or contact. Use ↑ and ↓ for command history. Type clear to reset the display or exit to close.' };
      case 'whoami':
        return {
          text: 'Ernesto Cardenas · Systems Administrator at Carvana\nSan Bernardino, CA · Remote field services, networking, and AI for IT operations.',
          links: [['More about me', '#about']]
        };
      case 'projects':
      case 'ls':
        return {
          text: 'Two AI tools, a network simulator, and hands-on systems labs.',
          links: [['Fielddesk', '#fielddesk'], ['Ops Copilot', '#ops-copilot'], ['All projects', '#work']]
        };
      case 'trace':
        return traceExample();
      case 'experience':
        return {
          text: Array.from(document.querySelectorAll('.experience-summary'), row => {
            const [dates, company, role] = row.children;
            return company.textContent + ' · ' + role.textContent + '\n' + dates.firstChild.textContent.trim();
          }).join('\n\n'),
          links: [['Work history', '#experience']]
        };
      case 'skills':
        return { text: 'Networking, systems administration, identity, security monitoring, and AI integration.', links: [['Technical skills', '#toolkit']] };
      case 'resume':
      case 'résumé':
        return { text: 'View my résumé or save a copy as a PDF.', links: [['View résumé', 'resume.html']] };
      case 'contact':
        return {
          text: 'Email me or get in touch on LinkedIn.',
          links: [['nesdancard@gmail.com', 'mailto:nesdancard@gmail.com'], ['LinkedIn', 'https://www.linkedin.com/in/nescardenas']]
        };
      default:
        return { text: 'Unknown command. Type help for the list of portfolio commands.' };
    }
  }

  function run(input) {
    const action = input.trim().toLowerCase();
    if (!action) return;
    command.value = '';
    if (action === 'exit') {
      terminal.close();
      return;
    }
    if (action === 'clear') {
      log.replaceChildren();
      return;
    }
    const { text, links = [] } = responseFor(action);
    if (history.at(-1) !== action) history.push(action);
    if (history.length > 30) history.shift();
    position = history.length;

    const line = document.createElement('p');
    const echo = document.createElement('strong');
    echo.textContent = '$ ' + action + '\n';
    line.append(echo, text);
    if (links.length) line.append(document.createElement('br'));
    for (const [label, href] of links) {
      const link = document.createElement('a');
      link.textContent = label;
      link.href = href;
      if (href.startsWith('#')) {
        link.addEventListener('click', event => {
          terminal.close();
          if (action === 'trace') {
            event.preventDefault();
            document.querySelector('[data-nt-example]').click();
          }
        });
      } else if (!href.startsWith('mailto:')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      line.append(link);
    }
    log.append(line);
    if (log.childElementCount > 30) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }

  launcher.addEventListener('click', () => {
    terminal.showModal();
    if (!log.childElementCount) run('whoami');
    if (window.matchMedia('(pointer: fine)').matches) command.focus({ preventScroll: true });
  });
  terminal.querySelector('.icon-button').addEventListener('click', () => terminal.close());
  terminal.addEventListener('click', event => {
    if (event.target === terminal) {
      const rect = terminal.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) terminal.close();
    }
  });
  quickCommands.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) run(button.textContent);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    run(command.value);
  });
  command.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    position = Math.min(history.length, Math.max(0, position + (event.key === 'ArrowUp' ? -1 : 1)));
    command.value = history[position] || '';
  });
})();
