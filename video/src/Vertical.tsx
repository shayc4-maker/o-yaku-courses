import { AbsoluteFill, Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame, Easing } from 'remotion';
import timeline from '../public/capture-mobile/timeline.json';
import { fadeIn, Logo } from './components';
import { BODY, C, DISPLAY } from './theme';

/* Vertical 9:16 sketch: the engine's core idea, built on real mobile-viewport captures (430 css px). */
export const VW = 1080, VH = 1920;
const shots = Object.fromEntries(timeline.shots.map((s) => [s.name, s]));
const SCR_W = 860, SCR_H = 1300, K = SCR_W / 430; // css px → video px

const ease = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });

function Phone({ file, scroll, children }: { file: string; scroll: number; children?: React.ReactNode }) {
  return (
    <div style={{ position: 'absolute', left: (VW - SCR_W) / 2 - 18, top: 470, width: SCR_W + 36, height: SCR_H + 36, borderRadius: 70, background: C.stone900, padding: 18, boxShadow: '0 40px 90px rgba(0,0,0,.25)' }}>
      <div style={{ position: 'relative', width: SCR_W, height: SCR_H, borderRadius: 54, overflow: 'hidden', background: '#fff' }}>
        <Img src={staticFile(`capture-mobile/${file}`)} style={{ position: 'absolute', width: SCR_W, top: -scroll * K }} />
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-scroll * K}px)` }}>{children}</div>
      </div>
    </div>
  );
}

function Caption({ text, at = 0, top = 170, size = 64 }: { text: string; at?: number; top?: number; size?: number }) {
  const f = useCurrentFrame();
  const o = fadeIn(f, at, 12);
  return (
    <div style={{ position: 'absolute', top, left: 60, right: 60, textAlign: 'center', direction: 'rtl', fontFamily: DISPLAY, fontSize: size, lineHeight: 1.25, whiteSpace: "pre-line", color: C.stone900, opacity: o, transform: `translateY(${(1 - o) * 24}px)` }}>{text}</div>
  );
}

function Card({ lines, dark }: { lines: { t: string; at: number; size: number; color?: string }[]; dark?: boolean }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: dark ? C.stone900 : C.stone50, alignItems: 'center', justifyContent: 'center', direction: 'rtl', padding: 80, textAlign: 'center', gap: 40 }}>
      {lines.map((l) => (
        <div key={l.t} style={{ fontFamily: DISPLAY, fontSize: l.size, lineHeight: 1.2, color: l.color ?? (dark ? '#fff' : C.stone900), opacity: fadeIn(f, l.at, 14), transform: `translateY(${(1 - fadeIn(f, l.at, 14)) * 30}px)` }}>{l.t}</div>
      ))}
    </AbsoluteFill>
  );
}

const Hl = ({ b, at, color = C.clay500 }: { b: { x: number; y: number; w: number; h: number } | null | undefined; at: number; color?: string }) => {
  const f = useCurrentFrame();
  if (!b) return null;
  const o = fadeIn(f, at, 10);
  return <div style={{ position: 'absolute', left: (b.x - 6) * K, top: (b.y - 6) * K, width: (b.w + 12) * K, height: (b.h + 12) * K, border: `6px solid ${color}`, borderRadius: 18, opacity: o, transform: `scale(${1.15 - 0.15 * o})` }} />;
};

function Typing() {
  const f = useCurrentFrame();
  const n = Math.min(31, Math.max(0, Math.floor((f - 15) / 3)));
  const file = n === 0 ? shots['home-member'].file : shots[`type-${String(n).padStart(2, '0')}`].file;
  return (<><Phone file={file} scroll={ease(f, 0, 15, 0, 420)} /><Caption text="שואלים בשפה חופשית" /></>);
}

function Stages() {
  const f = useCurrentFrame();
  const order = ['stage-sent', 'stage-approved', 'stage-retrieval', 'stage-selection', 'stage-generation', 'stage-references'];
  const s = shots[order[Math.min(order.length - 1, Math.floor(f / 18))]];
  return (<><Phone file={s.file} scroll={ease(f, 0, 20, 420, 820)}><Hl b={shots['stage-references'].boxes.waiting} at={20} color={C.moss500} /></Phone><Caption text="המנוע מחפש רק בתוך השיעורים" /></>);
}

function Answer() {
  const f = useCurrentFrame();
  const a = shots.answer;
  return (<><Phone file={a.file} scroll={ease(f, 10, 140, 990, 1500)} /><Caption text="תשובה מנוסחת מתוך המקורות עצמם" /></>);
}

function Sources() {
  const f = useCurrentFrame();
  const a = shots.answer;
  return (<><Phone file={a.file} scroll={ease(f, 0, 40, 1500, 1880)}><Hl b={a.boxes.source3} at={40} /><Hl b={a.boxes.source3Link} at={60} /></Phone><Caption text={'לכל משפט: מאיזה שיעור,\nובאיזו דקה'} size={60} /></>);
}

export const V = { hook: 75, problem: 100, one: 80, typing: 125, stages: 120, answer: 150, sources: 120, nog: 105, logo: 105 };
export const VERTICAL_FRAMES = Object.values(V).reduce((a, b) => a + b, 0);

export function Vertical() {
  const f = useCurrentFrame();
  let t = 0;
  const seq = (key: keyof typeof V, node: React.ReactNode) => {
    const from = t; t += V[key];
    return <Sequence key={key} from={from} durationInFrames={V[key]}>{node}</Sequence>;
  };
  return (
    <AbsoluteFill style={{ background: C.stone100, fontFamily: BODY }}>
      {seq('hook', <Card lines={[{ t: timeline.question, at: 4, size: 92 }]} />)}
      {seq('problem', <Card dark lines={[{ t: 'באינטרנט יש מאה תשובות.', at: 4, size: 78 }, { t: 'רובן לא מתאימות לאקלים שלנו.', at: 34, size: 66, color: C.clay400 }]} />)}
      {seq('one', <Card lines={[{ t: 'כל מה שנאמר בשיעורי O-YAKU', at: 4, size: 74 }, { t: 'במאגר אחד', at: 26, size: 96, color: C.clay600 }]} />)}
      {seq('typing', <AbsoluteFill><Typing /></AbsoluteFill>)}
      {seq('stages', <AbsoluteFill><Stages /></AbsoluteFill>)}
      {seq('answer', <AbsoluteFill><Answer /></AbsoluteFill>)}
      {seq('sources', <AbsoluteFill><Sources /></AbsoluteFill>)}
      {seq('nog', <Card dark lines={[{ t: 'בלי ניחושים.', at: 4, size: 104 }, { t: 'אם אין מקור, אין תשובה.', at: 30, size: 76, color: C.clay400 }]} />)}
      {seq('logo', <AbsoluteFill style={{ background: C.stone50, alignItems: 'center', justifyContent: 'center', direction: 'rtl', gap: 50 }}><Logo size={150} /><div style={{ fontFamily: DISPLAY, fontSize: 84, color: C.stone900 }}>שאלו את O-YAKU</div><div style={{ fontSize: 52, color: C.clay600, direction: 'ltr' }}>o-yaku.com</div></AbsoluteFill>)}
      <Audio src={staticFile('music/koto-dance.mp3')} volume={(fr) => interpolate(fr, [0, 15, VERTICAL_FRAMES - 30, VERTICAL_FRAMES], [0, 0.35, 0.35, 0], { extrapolateRight: 'clamp' })} />
      <div style={{ position: 'absolute', bottom: 40, left: 0, right: 0, textAlign: 'center', fontSize: 26, color: C.stone500, direction: 'rtl', opacity: f > 315 && f < 795 ? 0.9 : 0 }}>סקיצה · תשובה מדומה לצורך ההדגמה</div>
    </AbsoluteFill>
  );
}
