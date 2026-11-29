import {hookBypassReason} from '../../scripts/vcs-command-policy.js';

export default function gitInterceptor(pi) {
  pi.on('tool_call', (event) => {
    if (event.toolName !== 'bash') return;
    const reason = hookBypassReason(event.input.command);
    if (reason) return {block: true, reason};
  });
}
