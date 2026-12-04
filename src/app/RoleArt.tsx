import { useId } from "react";
import { team, type Role } from "../../shared/model";
export function RoleArt({
  role,
  className = "",
}: {
  role: Role;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const mafia = team(role) === "Mafia";
  const ink = mafia ? "#f1d9ad" : "#163c4b",
    gold = "#d6a85f",
    coral = "#d77961",
    teal = "#4c9690";
  let symbol;
  switch (role) {
    case "Lawyer":
      symbol = (
        <>
          <path
            d="M63 51h74v87H63Z"
            fill="#f3dfb8"
            stroke={gold}
            strokeWidth="3"
          />
          <path
            d="M100 42v74m-35-53h70M77 63l-15 30h30Zm46 0-15 30h30Z"
            fill="none"
            stroke={ink}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M77 132h46m-37-12h28"
            stroke={ink}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="100" cy="45" r="7" fill={coral} />
        </>
      );
      break;
    case "Interrogator":
      symbol = (
        <>
          <path d="M43 43h66v48H77L60 106V91H43Z" fill={ink} />
          <path
            d="M91 74h66v48h-17v15l-19-15H91Z"
            fill={teal}
            stroke={gold}
            strokeWidth="2"
          />
          <circle cx="68" cy="65" r="5" fill={gold} />
          <circle cx="86" cy="65" r="5" fill={gold} />
          <path
            d="M116 91q13-10 17 1 2 7-9 11m0 9v1"
            fill="none"
            stroke="#fff1d4"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      );
      break;
    case "Informant":
      symbol = (
        <>
          <rect x="61" y="37" width="78" height="105" rx="8" fill={ink} />
          <path d="M73 51h54v28H73Z" fill={gold} />
          <path
            d="M84 89v17m16-17v17m16-17v17m-32 9v13m16-13v13m16-13v13"
            stroke="#e9dfcd"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="m83 65 8-7 9 10 15-10"
            fill="none"
            stroke={teal}
            strokeWidth="4"
          />
          <circle cx="140" cy="45" r="13" fill={coral} />
          <path d="M140 38v10m0 4v1" stroke="#fff1d4" strokeWidth="3" />
        </>
      );
      break;
    case "Godfather":
    case "Mafia":
      symbol = (
        <>
          <path d="M58 134q12-27 42-27t42 27l8 23H50Z" fill={ink} />
          <path d="m81 109 19 25 19-25-19 9Z" fill={coral} />
          <path
            d="M76 63q1 48 24 52t24-52"
            fill={mafia ? "#cd8b68" : "#e9c39b"}
          />
          <path d="M71 61q29 10 58 0l-9-28H81Z" fill={ink} />
          <path d="M60 65q40 12 80 0" stroke={ink} strokeWidth="9" />
          <path
            d="M79 77q9-10 21 0 12-10 21 0l-7 13-14-5-14 5Z"
            fill="#152e3c"
          />
          <path d="m88 111 12 7 12-7v14l-12-7-12 7Z" fill="#102b39" />
          <path d="M86 50h29" stroke={gold} strokeWidth="5" />
        </>
      );
      break;
    case "Killer":
      symbol = (
        <>
          <path d="m104 26 14 67-18 12-15-17Z" fill={ink} />
          <path d="m104 26-4 79" stroke={gold} strokeWidth="2" />
          <path
            d="m77 99 47-5"
            stroke={coral}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path d="m95 102 5 35" stroke={gold} strokeWidth="12" />
          <circle cx="101" cy="144" r="8" fill={coral} />
          <path
            d="m61 61 9-5m63 63 8 4m-3-72 5-7"
            stroke={gold}
            strokeWidth="2"
          />
        </>
      );
      break;
    case "Hitman":
      symbol = (
        <>
          <g transform="rotate(-13 100 85)">
            <rect x="63" y="31" width="76" height="117" rx="8" fill={ink} />
            <rect x="69" y="37" width="64" height="105" rx="4" fill="#f1dfbc" />
            <path d="M78 76q22-27 44 0l-7 24-15-8-15 8Z" fill="#21495a" />
            <path d="m85 76 10 3m10 0 10-3" stroke={gold} strokeWidth="4" />
            <path d="m96 117 5-9 5 9-5 9Z" fill={coral} />
            <circle cx="80" cy="48" r="3" fill={coral} />
            <circle cx="122" cy="131" r="3" fill={coral} />
          </g>
        </>
      );
      break;
    case "Heir":
      symbol = (
        <>
          <path
            d="M61 46h78v96H61Z"
            fill="#f1dfbc"
            stroke={gold}
            strokeWidth="3"
          />
          <path d="m75 77-7-24 20 12 12-26 12 26 20-12-7 24Z" fill={ink} />
          <path d="M77 84h46" stroke={coral} strokeWidth="5" />
          <circle
            cx="92"
            cy="108"
            r="11"
            fill="none"
            stroke={ink}
            strokeWidth="5"
          />
          <path
            d="m102 115 17 17m-8-8 5-5"
            stroke={ink}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="M70 137h60" stroke={gold} strokeWidth="2" />
        </>
      );
      break;
    case "Detective":
    case "Analyst":
      symbol =
        role === "Detective" ? (
          <>
            <circle
              cx="92"
              cy="73"
              r="32"
              fill="#cde1d7"
              stroke={ink}
              strokeWidth="10"
            />
            <path
              d="m116 99 28 33"
              stroke={ink}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M74 72q0-17 17-20"
              stroke="white"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path d="m89 70 6-9 5 9-5 9Z" fill={coral} />
            <path d="m49 120 28-5m-15 15 21-4" stroke={gold} strokeWidth="3" />
          </>
        ) : (
          <>
            <path d="m100 33 46 89H54Z" fill="#285f73" />
            <path d="m100 33 5 89h41Z" fill={teal} />
            <path d="m100 33 5 89H54Z" fill="#8dbbb1" />
            <path
              d="m27 84 55 0m37-3 52-17m-48 31 48 2m-42 8 43 24"
              stroke={gold}
              strokeWidth="3"
            />
            <circle cx="100" cy="139" r="4" fill={coral} />
          </>
        );
      break;
    case "Doctor":
      symbol = (
        <>
          <rect x="53" y="67" width="94" height="69" rx="13" fill={ink} />
          <path
            d="M81 67V48q19-10 38 0v19"
            fill="none"
            stroke={ink}
            strokeWidth="9"
          />
          <path d="M53 88h94" stroke={gold} strokeWidth="3" />
          <rect x="85" y="87" width="30" height="32" rx="7" fill="#f1dfbc" />
          <path d="M100 93v20m-10-10h20" stroke={coral} strokeWidth="6" />
          <path d="m61 136-4 10m84-10 4 10" stroke={gold} strokeWidth="4" />
        </>
      );
      break;
    case "Spy":
      symbol = (
        <>
          <path
            d="m66 56-10 54h38l6-39 6 39h38l-10-54-22-5-12 15-12-15Z"
            fill={ink}
          />
          <circle
            cx="74"
            cy="109"
            r="28"
            fill={ink}
            stroke={gold}
            strokeWidth="3"
          />
          <circle
            cx="126"
            cy="109"
            r="28"
            fill={ink}
            stroke={gold}
            strokeWidth="3"
          />
          <circle cx="74" cy="109" r="19" fill={teal} />
          <circle cx="126" cy="109" r="19" fill={teal} />
          <path
            d="m64 100 11-5m41 5 11-5"
            stroke="#e2e9d3"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path d="M89 77h22" stroke={coral} strokeWidth="6" />
        </>
      );
      break;
    case "Accountant":
    case "Journalist":
      symbol = (
        <>
          <path d="M55 39h77v97H55Z" fill={ink} />
          <path
            d="M64 34h77v97H64Z"
            fill="#f3dfb8"
            stroke={gold}
            strokeWidth="2"
          />
          <path
            d="M74 47h54v20H74Z"
            fill={role === "Accountant" ? teal : coral}
          />
          <path
            d="M75 79h51m-51 10h51m-51 10h51m-51 10h31"
            stroke="#3c6470"
            strokeWidth="3"
          />
          {role === "Accountant" ? (
            <path d="M99 75v42m18-42v42" stroke={gold} strokeWidth="2" />
          ) : (
            <rect x="107" y="100" width="20" height="17" fill={teal} />
          )}
          <path
            d="M54 133q6 11 14 0h73"
            fill="none"
            stroke={ink}
            strokeWidth="6"
          />
        </>
      );
      break;
    case "Silencer":
      symbol = (
        <>
          <path d="M69 109q9-15 9-36 0-29 23-29t23 29q0 21 10 36Z" fill={ink} />
          <path
            d="M65 111h74"
            stroke={gold}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path d="M91 122q10 16 20 0" fill={coral} />
          <path d="m54 42 94 98" stroke={coral} strokeWidth="8" />
          <circle cx="100" cy="37" r="5" fill={gold} />
        </>
      );
      break;
    case "Fixer":
      symbol = (
        <>
          <rect x="53" y="59" width="94" height="66" rx="6" fill={ink} />
          <path
            d="m56 64 44 32 44-32"
            fill="none"
            stroke={gold}
            strokeWidth="3"
          />
          <path d="m69 91-15 29m77-29 15 29" stroke={gold} strokeWidth="2" />
          <circle cx="106" cy="111" r="19" fill={coral} />
          <path d="m98 103 16 16m0-16-16 16" stroke="#f9ead5" strokeWidth="4" />
          <path d="m87 49 8-19h30l-8 22" fill="#f3dfb8" />
          <path
            d="m99 39 5 5 11-11"
            stroke={teal}
            strokeWidth="3"
            fill="none"
          />
        </>
      );
      break;
    case "Bodyguard":
    case "Mayor":
      symbol = (
        <>
          <path d="m100 34 43 16v38q-2 37-43 58-41-21-43-58V50Z" fill={ink} />
          <path
            d="m100 44 33 13v30q-2 28-33 47-31-19-33-47V57Z"
            fill="none"
            stroke={gold}
            strokeWidth="3"
          />
          {role === "Bodyguard" ? (
            <path
              d="m100 62 8 16 18 3-13 13 3 19-16-9-16 9 3-19-13-13 18-3Z"
              fill={gold}
            />
          ) : (
            <>
              <circle cx="100" cy="83" r="17" fill={gold} />
              <path d="m87 98-6 22 19-9 19 9-6-22" fill={coral} />
              <circle
                cx="100"
                cy="83"
                r="10"
                fill="none"
                stroke={ink}
                strokeWidth="2"
              />
            </>
          )}
        </>
      );
      break;
    case "Judge":
      symbol = (
        <>
          <g transform="rotate(-32 100 83)">
            <rect x="64" y="45" width="73" height="30" rx="4" fill={ink} />
            <path d="M75 42v36m51-36v36" stroke={gold} strokeWidth="5" />
            <rect x="94" y="75" width="13" height="66" rx="4" fill={coral} />
          </g>
          <path d="M56 144h91l-7-13H63Z" fill={ink} />
          <path d="M66 131h64" stroke={gold} strokeWidth="4" />
        </>
      );
      break;
    default:
      symbol = (
        <>
          <path d="m49 83 51-44 51 44" fill={coral} />
          <path d="M60 82h80v62H60Z" fill={ink} />
          <path d="M85 144v-39h30v39" fill={gold} />
          <path d="M70 91h12v15H70Zm48 0h12v15h-12Z" fill="#e9c682" />
          <path d="M94 114h12m-6-7v18" stroke={ink} strokeWidth="2" />
          <path d="M127 38v21l13 12V38Z" fill={ink} />
        </>
      );
  }
  return (
    <svg
      viewBox="0 0 200 170"
      className={`role-art ${mafia ? "art-mafia" : "art-town"} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`art-${id}`}>
          <stop stopColor={mafia ? "#365168" : "#fff8e7"} />
          <stop offset="1" stopColor={mafia ? "#182c40" : "#e9dfcd"} />
        </radialGradient>
      </defs>
      <rect width="200" height="170" rx="16" fill={`url(#art-${id})`} />
      <circle
        cx="100"
        cy="82"
        r="61"
        fill="none"
        stroke={mafia ? "#647582" : "#cbbf9e"}
        strokeWidth=".8"
      />
      <path
        d="M18 147V73q0-65 82-65t82 65v74M28 147V72q0-52 72-52t72 52v75"
        fill="none"
        stroke={gold}
        strokeOpacity=".4"
        strokeWidth=".8"
      />
      <path
        d="m25 26 2 5 5 2-5 2-2 5-2-5-5-2 5-2Zm149 84 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"
        fill={gold}
      />
      {symbol}
      <path d="M29 155h142" stroke={gold} strokeOpacity=".5" strokeWidth=".8" />
    </svg>
  );
}
export function PhasePicture({ type }: { type: "night" | "day" | "vote" }) {
  return (
    <svg
      viewBox="0 0 120 100"
      aria-hidden="true"
      className={`phase-picture phase-${type}`}
    >
      <rect
        width="120"
        height="100"
        rx="17"
        fill={
          type === "night" ? "#18344b" : type === "day" ? "#f4dfb4" : "#d5e5df"
        }
      />
      {type === "night" ? (
        <>
          <circle cx="78" cy="32" r="19" fill="#ebcb89" />
          <circle cx="86" cy="25" r="17" fill="#18344b" />
          <path
            d="M15 88V58l16-14 16 14v30m0 0V69l15-16 15 16v19m0 0V50l15-16 15 16v38"
            fill="#407c82"
          />
          <path d="M22 65h7v10h-7m59-20h8v11h-8" fill="#efd193" />
          <path d="m23 22 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#b98c4d" />
        </>
      ) : type === "day" ? (
        <>
          <circle cx="61" cy="39" r="20" fill="#d37b59" />
          <path
            d="M61 9V2m0 74v-7M31 38H20m82 0H91M40 17l-6-7m48 7 6-7"
            stroke="#b89a58"
            strokeWidth="2"
          />
          <path d="M12 83q26-29 50-9 23-22 47 0v26H12Z" fill="#376d6d" />
          <path
            d="M16 86q36-14 61 1t30 0"
            fill="none"
            stroke="#e6c17d"
            strokeWidth="2"
          />
        </>
      ) : (
        <>
          <path d="M27 49h67v37H27Z" fill="#234b5d" />
          <path d="m27 49 14-13h39l14 13" fill="#396a73" />
          <path d="M47 51h30" stroke="#102b3f" strokeWidth="4" />
          <g transform="rotate(12 62 30)">
            <rect x="48" y="9" width="29" height="40" rx="2" fill="#fff3d8" />
            <path
              d="m54 27 7 7 11-16"
              fill="none"
              stroke="#ce725b"
              strokeWidth="3"
            />
          </g>
          <path d="M38 76h44" stroke="#c9a66b" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}
