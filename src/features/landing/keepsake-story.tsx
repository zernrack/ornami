import { Text } from "@/features/i18n/language";

const steps = [
  [
    "Create your tree",
    "You name your tree “Pasko at Home” and choose a warm golden glow.",
  ],
  [
    "Invite a friend",
    "You send Maya your public invite link. Your recovery code stays private.",
  ],
  [
    "A keepsake arrives",
    "Maya wraps a little parol with a greeting that stays sealed until Christmas.",
  ],
  [
    "Open on Christmas Day",
    "“Remember the parol we made with Lola? I still light it every December.” — Maya",
  ],
] as const;

// Small, static spot illustrations keep the story independent of the 3D viewer.
function Keepsake({ step }: { step: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className="w-full">
      <circle cx="50" cy="50" r="44" fill="#ffedc9" />
      <path
        fill="#b77b23"
        d="m17 16 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm68 45 2 8 6 2-6 2-2 8-2-8-6-2 6-2z"
      />
      {step === 0 && (
        <>
          <path fill="#ad5027" d="M38 70h24l-3 18H41z" />
          <path fill="currentColor" d="M50 19 16 73Q50 83 84 73Z" />
          <path fill="#18604b" d="M50 19 22 56Q50 67 78 56Z" />
          <path fill="#217459" d="M50 19 30 42Q50 51 70 42Z" />
          <image href="/parol.svg" x="39" y="6" width="22" height="26" />
          {[32, 49, 67].map((x, i) => (
            <circle key={x} cx={x} cy={[56, 38, 65][i]} r="3" fill="#ffce54" />
          ))}
        </>
      )}
      {step === 2 && (
        <>
          <path
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
            d="M13 36Q32 19 89 16M26 27l-1-13m7 12-5 15m42-23 9 12"
          />
          <image href="/parol.svg" x="23" y="22" width="54" height="63" />
        </>
      )}
      {(step === 1 || step === 3) && (
        <g transform={step === 1 ? "rotate(-12 50 50)" : undefined}>
          {step === 3 && (
            <>
              <path fill="#b02824" d="M17 47 50 15 83 47v30H17z" />
              <rect
                x="25"
                y="23"
                width="50"
                height="52"
                rx="3"
                fill="#fffaf0"
              />
              <path
                stroke="#b77b23"
                strokeWidth="2"
                d="M33 33h34M33 41h25M33 49h32"
              />
            </>
          )}
          <path fill="#ce812c" d="M17 47h66v32H17z" />
          <path fill="#efb851" d="M17 47 50 65 83 47v32H17z" />
          <path fill="#ffda80" d="M17 79 50 58 83 79z" />
          {step === 1 && (
            <path fill="#fffaf0" stroke="#ce812c" d="M17 47V36h66v11L50 65z" />
          )}
          <path fill="#b02824" d="M50 58c-9-11-19 2 0 13 19-11 9-24 0-13" />
        </g>
      )}
    </svg>
  );
}

export function KeepsakeStory() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-4 border-t bg-background px-5 py-12 sm:py-16"
    >
      <h2 className="text-center font-heading text-4xl tracking-tight text-balance sm:text-5xl">
        <Text copy="How it works" />
      </h2>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        <Text copy="An example from Maya’s Christmas" />
      </p>
      <ol className="mx-auto mt-9 grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([title, detail], index) => (
          <li
            key={title}
            className="flex min-w-0 items-start gap-4 sm:block sm:text-center"
          >
            <div className="w-1/4 max-w-24 shrink-0 sm:mx-auto sm:mb-4 sm:w-full">
              <Keepsake step={index} />
            </div>
            <div className="min-w-0">
              <h3 className="mb-2 font-heading text-2xl leading-tight text-balance">
                <Text copy={title} />
              </h3>
              <p
                className={
                  index === 3
                    ? "font-heading text-lg leading-snug text-primary italic"
                    : "leading-relaxed text-muted-foreground"
                }
              >
                <Text copy={detail} />
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
