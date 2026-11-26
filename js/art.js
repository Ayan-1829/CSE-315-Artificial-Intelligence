/* ===================== art.js : one decorative illustration per topic ===================== */
/* Shown on each topic's title slide and as a thumbnail in the topic list.
   Mount with <span class="topic-art" data-art="3" aria-hidden="true"></span>; colours come from the
   theme variables, so the drawings follow light and dark mode. */
const TOPIC_ART = (() => {
  const bg = '<circle cx="200" cy="165" r="142" class="ta-bg"/>';
  const head = (id) => `<defs><marker id="ta${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ta-fill-ink"/></marker></defs>`;
  const arrow = (id) => `marker-end="url(#ta${id})"`;
  return {
    /* 1. Introduction: an agent sensing and acting on its environment */
    1: `${bg}${head(1)}
      <rect x="138" y="96" width="124" height="120" rx="22" class="ta-ac"/>
      <circle cx="176" cy="142" r="13" class="ta-paper"/><circle cx="224" cy="142" r="13" class="ta-paper"/>
      <circle cx="176" cy="142" r="5" class="ta-fill-ink"/><circle cx="224" cy="142" r="5" class="ta-fill-ink"/>
      <rect x="170" y="180" width="60" height="10" rx="5" class="ta-paper"/>
      <path d="M200,96 V70" class="ta-line"/><circle cx="200" cy="62" r="9" class="ta-acc"/>
      <path d="M86,156 H130" class="ta-line" ${arrow(1)}/><text x="74" y="140" class="ta-s">percepts</text>
      <path d="M270,156 H314" class="ta-line" ${arrow(1)}/><text x="326" y="140" class="ta-s">actions</text>
      <rect x="120" y="236" width="160" height="28" rx="10" class="ta-soft1"/><text x="200" y="256" class="ta-s">environment</text>`,
    /* 2. Uninformed search: a tree expanded level by level */
    2: `${bg}
      <path d="M200,80 L130,150 M200,80 L270,150 M130,150 L96,226 M130,150 L164,226 M270,150 L236,226 M270,150 L304,226" class="ta-line"/>
      <circle cx="200" cy="80" r="24" class="ta-ac"/><text x="200" y="87" class="ta-s ta-on-ac">S</text>
      <circle cx="130" cy="150" r="20" class="ta-soft1"/><circle cx="270" cy="150" r="20" class="ta-soft1"/>
      <circle cx="96" cy="226" r="16" class="ta-card"/><circle cx="164" cy="226" r="16" class="ta-card"/><circle cx="236" cy="226" r="16" class="ta-card"/>
      <circle cx="304" cy="226" r="18" class="ta-acc"/><text x="304" y="232" class="ta-s ta-on-ac">G</text>
      <rect x="60" y="262" width="280" height="24" rx="10" class="ta-faint"/><text x="200" y="279" class="ta-s">fringe: queue · stack · priority</text>`,
    /* 3. Informed search: a straight line to the goal over a map */
    3: `${bg}${head(3)}
      <path d="M90,226 L150,170 L214,196 L262,120 L312,92" class="ta-line"/>
      <path d="M90,226 L312,92" class="ta-dash" ${arrow(3)}/>
      <circle cx="90" cy="226" r="18" class="ta-ac"/><text x="90" y="232" class="ta-s ta-on-ac">S</text>
      <circle cx="150" cy="170" r="12" class="ta-soft1"/><circle cx="214" cy="196" r="12" class="ta-soft1"/><circle cx="262" cy="120" r="12" class="ta-soft1"/>
      <circle cx="312" cy="92" r="20" class="ta-acc"/><text x="312" y="98" class="ta-s ta-on-ac">G</text>
      <text x="236" y="190" class="ta-s">h(n)</text><text x="200" y="268" class="ta-t">f = g + h</text>`,
    /* 4. CSP: a coloured constraint graph */
    4: `${bg}
      <path d="M130,110 L230,90 L290,170 L210,236 L120,200 Z M130,110 L210,236 M230,90 L120,200" class="ta-line"/>
      <circle cx="130" cy="110" r="24" class="ta-ac"/><circle cx="230" cy="90" r="24" class="ta-acc"/><circle cx="290" cy="170" r="24" class="ta-soft2"/>
      <circle cx="210" cy="236" r="24" class="ta-ac"/><circle cx="120" cy="200" r="24" class="ta-soft2"/>
      <text x="200" y="290" class="ta-s">neighbours must differ</text>`,
    /* 5. Local search: climbing a landscape */
    5: `${bg}${head(5)}
      <path d="M60,250 C90,200 110,160 140,190 C170,220 190,90 230,80 C270,70 280,180 300,170 C320,160 330,200 345,250 Z" class="ta-soft1"/>
      <path d="M60,250 C90,200 110,160 140,190 C170,220 190,90 230,80 C270,70 280,180 300,170 C320,160 330,200 345,250" class="ta-line"/>
      <circle cx="230" cy="80" r="10" class="ta-acc"/><text x="230" y="62" class="ta-s">global max</text>
      <circle cx="122" cy="170" r="9" class="ta-ac"/><text x="104" y="150" class="ta-s">stuck?</text>
      <path d="M176,170 C186,140 196,112 214,92" class="ta-dash" ${arrow(5)}/>`,
    /* 6. Adversarial search: MAX and MIN levels */
    6: `${bg}
      <path d="M200,86 L130,170 M200,86 L270,170 M130,170 L100,246 M130,170 L160,246 M270,170 L240,246 M270,170 L300,246" class="ta-line"/>
      <polygon points="200,62 226,104 174,104" class="ta-ac"/>
      <polygon points="130,190 154,150 106,150" class="ta-acc"/><polygon points="270,190 294,150 246,150" class="ta-acc"/>
      <rect x="86" y="232" width="28" height="28" rx="4" class="ta-card"/><rect x="146" y="232" width="28" height="28" rx="4" class="ta-card"/>
      <rect x="226" y="232" width="28" height="28" rx="4" class="ta-faint"/><rect x="286" y="232" width="28" height="28" rx="4" class="ta-faint"/>
      <text x="100" y="252" class="ta-s">3</text><text x="160" y="252" class="ta-s">12</text><text x="240" y="252" class="ta-s">2</text><text x="300" y="252" class="ta-s">✂</text>
      <text x="200" y="292" class="ta-s">MAX ▲ · MIN ▼</text>`,
    /* 7. Uncertainty: dice and a small Bayesian network */
    7: `${bg}${head(7)}
      <rect x="84" y="96" width="78" height="78" rx="14" class="ta-card"/><circle cx="104" cy="116" r="7" class="ta-fill-ink"/><circle cx="142" cy="154" r="7" class="ta-fill-ink"/><circle cx="123" cy="135" r="7" class="ta-fill-ink"/>
      <ellipse cx="270" cy="96" rx="46" ry="22" class="ta-ac"/><text x="270" y="102" class="ta-s ta-on-ac">Rain</text>
      <ellipse cx="270" cy="200" rx="46" ry="22" class="ta-soft2"/><text x="270" y="206" class="ta-s">Train</text>
      <path d="M270,118 V170" class="ta-line" ${arrow(7)}/>
      <text x="200" y="262" class="ta-t">P(a | b)</text>`,
    /* 8. Fuzzy logic: overlapping membership curves */
    8: `${bg}
      <path d="M70,240 H330" class="ta-line"/><path d="M70,240 V90" class="ta-line"/>
      <path d="M70,110 H130 L190,240" class="ta-line-acc"/><path d="M130,240 L200,110 L270,240" class="ta-stroke-acc"/><path d="M210,240 L270,110 H330" class="ta-line-acc"/>
      <path d="M200,110 V240" class="ta-dash"/><circle cx="200" cy="110" r="8" class="ta-acc"/>
      <text x="100" y="98" class="ta-s">cold</text><text x="200" y="92" class="ta-s">warm</text><text x="300" y="98" class="ta-s">hot</text>
      <text x="200" y="276" class="ta-s">degree of membership 0 … 1</text>`,
    /* 9. Reinforcement learning: a gridworld with values */
    9: `${bg}
      <rect x="100" y="90" width="200" height="150" rx="10" class="ta-card"/>
      <path d="M150,90 V240 M200,90 V240 M250,90 V240 M100,140 H300 M100,190 H300" class="ta-line-thin"/>
      <rect x="250" y="90" width="50" height="50" class="ta-acc"/><text x="275" y="122" class="ta-s ta-on-ac">+1</text>
      <rect x="250" y="140" width="50" height="50" class="ta-soft2"/><text x="275" y="172" class="ta-s">−1</text>
      <rect x="150" y="140" width="50" height="50" class="ta-faint"/>
      <text x="125" y="122" class="ta-s">→</text><text x="175" y="122" class="ta-s">→</text><text x="225" y="122" class="ta-s">→</text>
      <text x="125" y="172" class="ta-s">↑</text><text x="225" y="172" class="ta-s">↑</text>
      <circle cx="125" cy="215" r="13" class="ta-ac"/><text x="200" y="280" class="ta-s">Q(s, a) ← reward</text>`,
    /* 10. Ethics: a balance */
    10: `${bg}
      <path d="M200,80 V250 M150,250 H250 M110,120 H290" class="ta-line"/>
      <circle cx="200" cy="80" r="10" class="ta-ac"/>
      <path d="M110,120 L80,184 H140 Z" class="ta-soft1"/><path d="M290,120 L260,184 H320 Z" class="ta-soft2"/>
      <path d="M70,184 Q110,214 150,184" class="ta-line"/><path d="M250,184 Q290,214 330,184" class="ta-line"/>
      <text x="110" y="232" class="ta-s">fair</text><text x="290" y="232" class="ta-s">safe</text>
      <text x="200" y="290" class="ta-s">aligned with human values</text>`
  };
})();

(function mountTopicArt() {
  document.querySelectorAll('[data-art]').forEach((el) => {
    const art = TOPIC_ART[el.getAttribute('data-art')];
    if (art) el.innerHTML = `<svg viewBox="0 0 400 320" class="ta-svg" focusable="false">${art}</svg>`;
  });
})();
