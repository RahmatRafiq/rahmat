'use client';

import { useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { siteConfig } from '../../config/site';

/**
 * Contact as a terminal session, the native ground of a backend engineer
 * and SOC analyst: a few commands whose output is the real way to reach
 * me (mailto and profile links), plus a one-tap copy of the address. Lines
 * print in sequence once, when the window enters view; reduced motion shows
 * them all at once. No fake form: the old message box never sent anything.
 */
export default function Contact() {
    const t = useTranslations('Contact');
    const reduce = useReducedMotion();
    const [copied, setCopied] = useState(false);

    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(siteConfig.email);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            window.prompt(t('copyEmail'), siteConfig.email);
        }
    };

    const links = [
        { key: 'email', label: siteConfig.email, href: `mailto:${siteConfig.email}`, external: false },
        { key: 'linkedin', label: siteConfig.links.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), href: siteConfig.links.linkedin, external: true },
        { key: 'github', label: siteConfig.links.github.replace(/^https?:\/\//, ''), href: siteConfig.links.github, external: true },
    ];

    // Each printed line fades in after the previous one.
    let line = 0;
    const print = () => {
        const i = line++;
        return reduce
            ? {}
            : {
                  variants: { off: { opacity: 0, y: 4 }, on: { opacity: 1, y: 0, transition: { duration: 0.25, delay: 0.12 + i * 0.11 } } },
              };
    };

    return (
        <section id="contact" data-world-section="contact" className="relative w-full py-28 md:py-40">
            <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-6 md:px-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16 lg:px-24">
                <div>
                    <p className="section-index mb-5" aria-hidden="true">(06)</p>
                    <h2 className="display-title mb-8 max-w-[12ch]">
                        {t('title1')} {t('title2')} {t('title3')}
                    </h2>
                    <p className="max-w-[44ch] text-lg leading-relaxed text-muted-foreground md:text-xl">{t('description')}</p>
                </div>

                {/* Terminal window */}
                <m.div
                    className="overflow-hidden rounded-2xl border border-foreground/15 bg-[#0b0820]/90 shadow-[0_40px_100px_rgb(0_0_0/0.5)] backdrop-blur-sm"
                    initial={reduce ? false : 'off'}
                    whileInView="on"
                    viewport={{ once: true, margin: '0px 0px -15% 0px' }}
                >
                    <div className="flex items-center gap-2 border-b border-foreground/10 px-4 py-3">
                        <span className="h-3 w-3 rounded-full bg-[#ff5f57]/80" aria-hidden="true" />
                        <span className="h-3 w-3 rounded-full bg-[#febc2e]/80" aria-hidden="true" />
                        <span className="h-3 w-3 rounded-full bg-[#28c840]/80" aria-hidden="true" />
                        <span className="ml-3 font-[family-name:var(--font-mono)] text-xs text-muted-foreground">rahmat@portfolio: ~</span>
                    </div>

                    <div className="space-y-1.5 p-5 font-[family-name:var(--font-mono)] text-[0.8rem] leading-relaxed sm:text-sm md:p-7">
                        <m.p {...print()}>
                            <Prompt /> whoami
                        </m.p>
                        <m.p {...print()} className="text-foreground">
                            {siteConfig.fullName} — {t('role')}
                        </m.p>

                        <m.p {...print()} className="pt-3">
                            <Prompt /> contact --list
                        </m.p>
                        <ul>
                            {links.map((l, i) => (
                                <m.li key={l.key} {...print()}>
                                    <a
                                        href={l.href}
                                        {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                        className="group grid grid-cols-[1.75rem_5.5rem_minmax(0,1fr)_auto] items-center gap-x-2 rounded-md py-1.5 transition-colors hover:bg-foreground/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-particle-b)] sm:grid-cols-[2rem_6.5rem_minmax(0,1fr)_auto]"
                                    >
                                        <span className="text-muted-foreground">[{i + 1}]</span>
                                        <span className="text-[var(--color-particle-b)]">{l.key}</span>
                                        <span className="truncate text-foreground group-hover:text-[var(--color-particle-a)]">{l.label}</span>
                                        <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
                                    </a>
                                </m.li>
                            ))}
                        </ul>

                        <m.p {...print()} className="pt-3">
                            <Prompt /> status
                        </m.p>
                        <m.p {...print()} className="flex items-center gap-2 text-foreground">
                            <span className="relative flex h-2 w-2" aria-hidden="true">
                                <span className="absolute inline-flex h-full w-full rounded-full bg-[#28c840] opacity-60 motion-safe:animate-ping" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#28c840]" />
                            </span>
                            {t('available')} · {siteConfig.location}
                        </m.p>

                        <m.div {...print()} className="flex flex-wrap items-center gap-3 pt-5">
                            <a
                                href={`mailto:${siteConfig.email}`}
                                className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2.5 font-sans text-sm font-semibold text-background transition-colors hover:bg-[var(--color-particle-a)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)]"
                            >
                                {t('emailLabel')}
                                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </a>
                            <button
                                type="button"
                                onClick={copyEmail}
                                className="inline-flex items-center gap-2 rounded-lg border border-foreground/20 px-4 py-2.5 font-sans text-sm font-semibold transition-colors hover:border-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)]"
                            >
                                {copied ? <Check className="h-4 w-4 text-[#28c840]" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                                <span aria-live="polite">{copied ? t('copied') : t('copyEmail')}</span>
                            </button>
                        </m.div>

                        <m.p {...print()} className="pt-3" aria-hidden="true">
                            <Prompt /> <span className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-foreground/80 motion-safe:animate-[caret_1.1s_steps(1)_infinite]" />
                        </m.p>
                    </div>
                </m.div>
            </div>
        </section>
    );
}

function Prompt() {
    return (
        <span aria-hidden="true">
            <span className="text-[var(--color-particle-b)]">~</span> <span className="text-[var(--color-particle-a)]">$</span>
        </span>
    );
}
