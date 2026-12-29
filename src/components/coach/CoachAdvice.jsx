export function CoachAdvice({ advice, missedMsgs }) {
  return (
    <section className="space-y-2">
      {advice.map((a, i) => (
        <div key={'a' + i} className="notice notice-txt">{a.icon} {a.text}</div>
      ))}
      {missedMsgs.map((m, i) => (
        <div key={'m' + i} className="notice notice-txt" data-tone="todo">{m}</div>
      ))}
    </section>
  );
}
