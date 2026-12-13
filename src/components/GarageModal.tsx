import type { CarState, UpgradeLevels, VisualMods } from '../types/game';
import { CAR_CATALOG } from '../systems/vehiclePhysics';

interface Props {
  car: CarState;
  onClose: () => void;
  onSelectOrBuyCar: (carId: string, price: number) => void;
  onPaintCar: (color: string) => void;
  onSetNeon: (color: string) => void;
  onUpgrade: (part: keyof UpgradeLevels, cost: number) => void;
  onToggleVisualMod: (mod: 'spoiler' | 'widebody', cost: number) => void;
  onSetRimColor: (color: string, cost: number) => void;
}

const PAINTS = [
  { name: 'Crimson', hex: '#e11d48' },
  { name: 'Midnight Blue', hex: '#2563eb' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Solar Gold', hex: '#eab308' },
  { name: 'Stealth Black', hex: '#18181b' },
  { name: 'Pearl White', hex: '#f8fafc' },
];

const NEONS = [
  { name: 'Off', hex: 'none' },
  { name: 'Cyan', hex: '#22d3ee' },
  { name: 'Violet', hex: '#c084fc' },
  { name: 'Lime', hex: '#4ade80' },
  { name: 'Hot Pink', hex: '#f472b6' },
];

const RIMS = [
  { name: 'Silver Alloy', hex: '#cbd5e1' },
  { name: 'Championship Gold', hex: '#fbbf24' },
  { name: 'Racing Red', hex: '#ef4444' },
  { name: 'Cyber Cyan', hex: '#22d3ee' },
];

export function GarageModal({
  car,
  onClose,
  onSelectOrBuyCar,
  onPaintCar,
  onSetNeon,
  onUpgrade,
  onToggleVisualMod,
  onSetRimColor,
}: Props) {
  const mods: VisualMods = car.visualMods ?? {
    spoiler: false,
    widebody: false,
    rimColor: '#cbd5e1',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-6 text-white font-sans overflow-y-auto">
      <div className="w-full max-w-3xl bg-zinc-950 border border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-6 my-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight">DEALERSHIP &amp; TUNING GARAGE</h2>
            <p className="text-xs text-zinc-400">
              Available Balance: <span className="text-emerald-400 font-bold">${car.cash.toLocaleString()}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold uppercase"
          >
            Back to Street [G]
          </button>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">Showroom Vehicles</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {CAR_CATALOG.map((item) => {
              const owned = car.ownedCars.includes(item.id);
              const equipped = car.selectedCarId === item.id;
              const canAfford = car.cash >= item.price;

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border flex flex-col justify-between ${
                    equipped ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-800 bg-zinc-900/70'
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm">{item.name}</div>
                    <div className="text-[11px] text-zinc-400 mt-1 space-y-0.5">
                      <div>Top Speed: {Math.round(item.maxSpeed * 3.6)} km/h</div>
                      <div>Accel: {item.accel} • Grip: {item.turnSpeed}</div>
                    </div>
                  </div>

                  <button
                    disabled={!owned && !canAfford}
                    onClick={() => onSelectOrBuyCar(item.id, item.price)}
                    className={`mt-3 w-full py-2 rounded-xl text-xs font-bold uppercase ${
                      equipped
                        ? 'bg-blue-600 text-white'
                        : owned
                        ? 'bg-zinc-800 hover:bg-zinc-700 text-white'
                        : canAfford
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? 'Equipped' : owned ? 'Select' : `Buy $${item.price}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Metallic Paint ($100)</h3>
              <div className="grid grid-cols-3 gap-2">
                {PAINTS.map((p) => (
                  <button
                    key={p.hex}
                    onClick={() => onPaintCar(p.hex)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-semibold ${
                      car.paintColor === p.hex ? 'border-white bg-zinc-800' : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: p.hex }} />
                    <span className="truncate">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Underglow Neon ($150)</h3>
              <div className="grid grid-cols-3 gap-2">
                {NEONS.map((n) => (
                  <button
                    key={n.hex}
                    onClick={() => onSetNeon(n.hex)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-semibold ${
                      car.neonColor === n.hex ? 'border-white bg-zinc-800' : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white/20"
                      style={{ backgroundColor: n.hex === 'none' ? '#27272a' : n.hex }}
                    />
                    <span className="truncate">{n.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Performance Tuning</h3>
              <div className="space-y-2">
                {(['engine', 'turbo', 'tires'] as (keyof UpgradeLevels)[]).map((part) => {
                  const lvl = car.upgrades[part];
                  const cost = lvl * 300;
                  const maxed = lvl >= 3;
                  return (
                    <div key={part} className="flex items-center justify-between bg-zinc-900 px-3.5 py-2 rounded-xl border border-zinc-800">
                      <div>
                        <span className="text-xs font-bold uppercase">{part}</span>
                        <span className="ml-2 text-xs text-blue-400 font-bold">LVL {lvl}/3</span>
                      </div>
                      <button
                        disabled={maxed || car.cash < cost}
                        onClick={() => onUpgrade(part, cost)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${
                          maxed
                            ? 'bg-zinc-800 text-zinc-500'
                            : car.cash >= cost
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-zinc-800 text-zinc-600'
                        }`}
                      >
                        {maxed ? 'Maxed' : `Upgrade $${cost}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Body Kit &amp; Rims</h3>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <button
                  onClick={() => onToggleVisualMod('spoiler', 200)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold uppercase flex items-center justify-between ${
                    mods.spoiler ? 'border-fuchsia-500 bg-fuchsia-500/15 text-fuchsia-200' : 'border-zinc-800 bg-zinc-900'
                  }`}
                >
                  <span>GT Spoiler</span>
                  <span>{mods.spoiler ? 'ON' : '$200'}</span>
                </button>
                <button
                  onClick={() => onToggleVisualMod('widebody', 250)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold uppercase flex items-center justify-between ${
                    mods.widebody ? 'border-fuchsia-500 bg-fuchsia-500/15 text-fuchsia-200' : 'border-zinc-800 bg-zinc-900'
                  }`}
                >
                  <span>Widebody</span>
                  <span>{mods.widebody ? 'ON' : '$250'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {RIMS.map((r) => (
                  <button
                    key={r.hex}
                    onClick={() => onSetRimColor(r.hex, 120)}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold ${
                      mods.rimColor === r.hex ? 'border-white bg-zinc-800' : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: r.hex }} />
                    <span className="truncate">{r.name} ($120)</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


