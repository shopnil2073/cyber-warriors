"use client";

import React, { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { removeBackground } from "../../../lib/bgRemoval";
import { PlayerFill, type FilledPlayer } from "./legacy";

export default function BirthdayCard() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);

  const [playerName, setPlayerName] = useState("");
  const [playerImage, setPlayerImage] = useState<string>("");

  // IMAGE CONTROLS
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [moveStep, setMoveStep] = useState(10);
  const [scale, setScale] = useState(1);
  const [borderWidth, setBorderWidth] = useState(4);
  const [borderColor, setBorderColor] = useState("#FFFFFF");
  const [brightness, setBrightness] = useState(100);

  const fillFromPlayer = (pl: FilledPlayer) => {
    setPlayerName(pl.name);
    if (pl.cutout) { setPlayerImage(pl.cutout); setPos({ x: 0, y: 0 }); setScale(1); }
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRemovingBg(true);
    setPos({ x: 0, y: 0 });
    setScale(1);

    try {
      const blob = await removeBackground(file, {
        model: "isnet_fp16",
        output: { format: "image/png", quality: 0.8 },
      });
      const base64Data = await blobToBase64(blob);
      setPlayerImage(base64Data);
    } catch (err) {
      console.error("AI BG Removal failed:", err);
      const reader = new FileReader();
      reader.onload = () => setPlayerImage(reader.result as string);
      reader.readAsDataURL(file);
    }
    setRemovingBg(false);
  };

  const moveImage = (direction: "up" | "down" | "left" | "right") => {
    if (!playerImage) return;
    setPos((prev) => {
      switch (direction) {
        case "up":
          return { ...prev, y: prev.y - moveStep };
        case "down":
          return { ...prev, y: prev.y + moveStep };
        case "left":
          return { ...prev, x: prev.x - moveStep };
        case "right":
          return { ...prev, x: prev.x + moveStep };
        default:
          return prev;
      }
    });
  };

  const downloadCard = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: false, pixelRatio: 3, quality: 1 });
      const link = document.createElement("a");
      link.download = `${(playerName || "Birthday_Card").replace(/\s+/g, "_")}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Download error", err);
      alert("Download failed!");
    }
    setDownloading(false);
  };

  const getBorderShadowStyle = () => {
    if (borderWidth === 0) return "drop-shadow(0px 15px 25px rgba(0,0,0,0.8))";
    const bw = `${borderWidth}px`;
    return `
      drop-shadow(${bw} 0px 0px ${borderColor})
      drop-shadow(-${bw} 0px 0px ${borderColor})
      drop-shadow(0px ${bw} 0px ${borderColor})
      drop-shadow(0px -${bw} 0px ${borderColor})
      drop-shadow(0px 15px 25px rgba(0,0,0,0.8))
    `;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 items-start p-2 md:p-0">
      <div className="bg-[#121624] border border-[#23293A] p-4 md:p-6 rounded-2xl space-y-4 shadow-xl w-full">
        <h3 className="text-xs font-black text-[#D4AF37] uppercase tracking-widest border-b border-[#23293A] pb-2 flex items-center gap-2">
          <span>🎂</span> BIRTHDAY CARD INPUTS
        </h3>
        <PlayerFill onFill={fillFromPlayer} />

        <div className="space-y-3.5">
          <div>
            <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">PLAYER NAME</label>
            <input type="text" value={playerName} onChange={(e) => setPlayerName(e.target.value)} className="w-full bg-[#0B0E14] border border-[#23293A] p-2.5 text-xs rounded-xl text-white font-bold outline-none focus:border-[#D4AF37]" />
          </div>

          <div>
            <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">PLAYER PHOTO</label>
            <input type="file" accept="image/*" onChange={handleImageUpload} className="w-full bg-[#0B0E14] border border-[#23293A] p-2 text-xs rounded-xl text-gray-400 file:bg-[#121624] file:border-0 file:text-[#D4AF37] file:font-bold cursor-pointer" />
            {removingBg && <p className="text-[10px] text-amber-400 mt-1 font-bold animate-pulse">⏳ Fast AI is removing background... Please wait.</p>}
          </div>

          {playerImage && (
            <div className="border border-[#23293A] bg-[#0B0E14] p-3.5 md:p-4 rounded-xl space-y-4">
              <span className="text-[10px] font-bold text-[#D4AF37] uppercase block">⚙️ IMAGE ADJUSTMENTS & POSITION CONTROLS</span>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-[9px] text-gray-400 font-bold uppercase">POSITION CONTROLS</label>
                  <div className="flex gap-1">
                    {[5, 10, 20].map((step) => (
                      <button key={step} type="button" onClick={() => setMoveStep(step)} className={`text-[8px] font-bold px-2 py-0.5 rounded ${moveStep === step ? "bg-[#D4AF37] text-black" : "bg-[#121624] text-gray-400 border border-gray-700"}`}>{step}px</button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1.5 bg-[#121624] p-3 rounded-xl border border-[#23293A]">
                  <button type="button" onClick={() => moveImage("up")} className="bg-[#23293A] active:scale-95 hover:bg-[#D4AF37] hover:text-black text-white p-2.5 rounded-lg text-xs font-bold w-12 border border-[#323B52] transition-all">▲</button>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => moveImage("left")} className="bg-[#23293A] active:scale-95 hover:bg-[#D4AF37] hover:text-black text-white p-2.5 rounded-lg text-xs font-bold w-12 border border-[#323B52] transition-all">◀</button>
                    <button type="button" onClick={() => moveImage("down")} className="bg-[#23293A] active:scale-95 hover:bg-[#D4AF37] hover:text-black text-white p-2.5 rounded-lg text-xs font-bold w-12 border border-[#323B52] transition-all">▼</button>
                    <button type="button" onClick={() => moveImage("right")} className="bg-[#23293A] active:scale-95 hover:bg-[#D4AF37] hover:text-black text-white p-2.5 rounded-lg text-xs font-bold w-12 border border-[#323B52] transition-all">▶</button>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[9px] text-gray-400 font-bold block mb-1.5">BORDER COLOR</label>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border border-gray-700 shrink-0" />
                  <div className="flex gap-1.5 shrink-0">
                    {["#FFFFFF", "#D4AF37", "#FFD700", "#FF0000", "#00E5FF", "#00FF66"].map((color) => (
                      <button key={color} type="button" onClick={() => setBorderColor(color)} className="w-6 h-6 rounded-full border border-gray-600 transition-transform active:scale-110" style={{ backgroundColor: color }} />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[9px] text-gray-400 font-bold mb-1"><span>BORDER OUTLINE THICKNESS</span><span className="text-[#D4AF37]">{borderWidth}px</span></div>
                <input type="range" min="0" max="15" step="1" value={borderWidth} onChange={(e) => setBorderWidth(parseInt(e.target.value))} className="w-full accent-[#D4AF37] cursor-pointer touch-none" />
              </div>

              <div>
                <div className="flex justify-between text-[9px] text-gray-400 font-bold mb-1"><span>BRIGHTNESS</span><span className="text-[#D4AF37]">{brightness}%</span></div>
                <input type="range" min="50" max="150" step="5" value={brightness} onChange={(e) => setBrightness(parseInt(e.target.value))} className="w-full accent-[#D4AF37] cursor-pointer touch-none" />
              </div>

              <div>
                <div className="flex justify-between text-[9px] text-gray-400 font-bold mb-1"><span>ZOOM / SCALE</span><span className="text-[#D4AF37]">{scale.toFixed(2)}x</span></div>
                <input type="range" min="0.5" max="2.5" step="0.05" value={scale} onChange={(e) => setScale(parseFloat(e.target.value))} className="w-full accent-[#D4AF37] cursor-pointer touch-none" />
              </div>

              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => { setPos({ x: 0, y: 0 }); setScale(1); setBorderWidth(4); setBorderColor("#FFFFFF"); setBrightness(100); }} className="w-full bg-gray-800 text-gray-300 py-2.5 text-xs font-bold rounded-lg border border-gray-700 hover:bg-gray-700">RESET POSITION & STYLE</button>
              </div>
            </div>
          )}
        </div>

        <button onClick={downloadCard} disabled={downloading || removingBg} className="w-full bg-[#D4AF37] text-black font-extrabold text-xs py-3.5 rounded-xl hover:brightness-110 active:scale-[0.99] transition-all uppercase cursor-pointer disabled:opacity-50 mt-4 shadow-lg flex items-center justify-center gap-2">
          <span>📥</span> {downloading ? "GENERATING..." : "DOWNLOAD BIRTHDAY CARD PNG"}
        </button>
      </div>

      <div className="space-y-2 w-full overflow-x-auto">
        <span className="text-[10px] font-mono text-[#D4AF37] uppercase tracking-widest block">BIRTHDAY TEMPLATE CANVAS PREVIEW (1080x1080):</span>
        <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/40 shadow-2xl bg-black max-w-[500px] mx-auto">
          <div ref={cardRef} className="relative w-[500px] h-[650px] select-none overflow-hidden bg-cover bg-center pointer-events-none" style={{ backgroundImage: `url('/birthday-bg.jpg')` }}>
            <div className="absolute left-[10%] right-[10%] bottom-[210px] top-[120px] flex items-end justify-center z-10 overflow-hidden pointer-events-none">
              {playerImage ? (
                <img
                  src={playerImage}
                  alt="Player Cutout"
                  draggable={false}
                  className="max-h-[98%] w-auto object-contain cursor-default"
                  style={{
                    filter: `${getBorderShadowStyle()} brightness(${brightness}%)`,
                    transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
                    transition: "transform 0.1s ease-out, filter 0.1s ease-out",
                  }}
                />
              ) : (
                <div className="text-[10px] font-bold text-gray-500 border border-dashed border-[#D4AF37]/30 p-6 rounded-2xl text-center bg-black/40 backdrop-blur-sm mb-12">UPLOAD PLAYER PHOTO</div>
              )}
            </div>

            <div className="absolute left-0 right-0 bottom-[100px] z-20 pointer-events-none text-center px-4">
              <h2 className="text-3xl font-black italic uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-white via-[#FFF0B3] to-[#D4AF37] drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)]">{playerName || ""}</h2>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}