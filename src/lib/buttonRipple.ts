import type React from 'react';

export function triggerButtonRipple(
  event: React.MouseEvent<HTMLElement>,
  variant: 'light' | 'dark' = 'light'
) {
  const target = event.currentTarget;
  const rect = target.getBoundingClientRect();
  const ripple = document.createElement('span');
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  ripple.className =
    variant === 'dark' ? 'wellink-ripple-dot wellink-ripple-dot--dark' : 'wellink-ripple-dot';
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;

  target.appendChild(ripple);
  window.setTimeout(() => {
    ripple.remove();
  }, 540);
}
