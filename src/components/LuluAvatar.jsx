import React from "react";

export function LuluAvatar({ mood, message }) {
  return (
    <div className={`mascot-stage mood-${mood}`} aria-label={`噜噜：${message}`}>
      <div className="sun-disc" />
      <img src={`${import.meta.env.BASE_URL}lulu.svg`} alt="噜噜，小小的学习陪伴者" />
      <div className="speech-bubble">{message}</div>
      <span className="mascot-status" aria-hidden="true" />
    </div>
  );
}
