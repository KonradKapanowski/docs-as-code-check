import React from 'react';
import styles from './DemoButton.module.css';

type Props = {
  href?: string;
  children: React.ReactNode;
  variant?: 'primary' | 'ghost';
};

export default function DemoButton({
  href = '#',
  children,
  variant = 'primary',
}: Props): React.ReactElement {
  return (
    <a
      className={variant === 'ghost' ? styles.ghost : styles.primary}
      href={href}
      target={href.startsWith('http') ? '_blank' : undefined}
      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}>
      {children}
    </a>
  );
}
