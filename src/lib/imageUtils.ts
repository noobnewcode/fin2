export function compressImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File không phải là hình ảnh hợp lệ.'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export interface PresetWallpaper {
  id: string;
  name: string;
  css: string;
  preview: string;
}

export const PRESET_WALLPAPERS: PresetWallpaper[] = [
  {
    id: 'aurora',
    name: 'Cực quang dịu',
    css: 'radial-gradient(at 15% 20%, rgba(56, 189, 248, 0.35) 0px, transparent 50%), radial-gradient(at 85% 15%, rgba(168, 85, 247, 0.3) 0px, transparent 50%), radial-gradient(at 50% 90%, rgba(16, 185, 129, 0.28) 0px, transparent 55%), linear-gradient(135deg, #e0f2fe 0%, #f5f3ff 50%, #ecfdf5 100%)',
    preview: 'linear-gradient(135deg, #38bdf8, #a855f7, #10b981)',
  },
  {
    id: 'sunrise',
    name: 'Bình minh pastel',
    css: 'radial-gradient(at 20% 25%, rgba(251, 146, 60, 0.35) 0px, transparent 55%), radial-gradient(at 80% 75%, rgba(244, 114, 182, 0.32) 0px, transparent 55%), linear-gradient(135deg, #fff7ed 0%, #fdf2f8 50%, #fef3c7 100%)',
    preview: 'linear-gradient(135deg, #fb923c, #f472b6, #fde68a)',
  },
  {
    id: 'ocean',
    name: 'Biển đêm sâu',
    css: 'radial-gradient(at 10% 10%, rgba(37, 99, 235, 0.55) 0px, transparent 55%), radial-gradient(at 90% 80%, rgba(14, 165, 233, 0.4) 0px, transparent 55%), linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0c4a6e 100%)',
    preview: 'linear-gradient(135deg, #0f172a, #2563eb, #0ea5e9)',
  },
  {
    id: 'lavender',
    name: 'Tím mộng mơ',
    css: 'radial-gradient(at 80% 10%, rgba(192, 132, 252, 0.4) 0px, transparent 50%), radial-gradient(at 15% 85%, rgba(99, 102, 241, 0.32) 0px, transparent 55%), linear-gradient(135deg, #f3e8ff 0%, #e0e7ff 50%, #fce7f3 100%)',
    preview: 'linear-gradient(135deg, #c084fc, #818cf8, #f472b6)',
  },
  {
    id: 'forest',
    name: 'Rừng sương sớm',
    css: 'radial-gradient(at 25% 15%, rgba(52, 211, 153, 0.35) 0px, transparent 50%), radial-gradient(at 85% 85%, rgba(20, 184, 166, 0.35) 0px, transparent 55%), linear-gradient(135deg, #ecfdf5 0%, #d1fae5 45%, #cffafe 100%)',
    preview: 'linear-gradient(135deg, #10b981, #14b8a6, #06b6d4)',
  },
  {
    id: 'nebula',
    name: 'Tinh vân tối',
    css: 'radial-gradient(at 20% 20%, rgba(139, 92, 246, 0.45) 0px, transparent 50%), radial-gradient(at 80% 70%, rgba(236, 72, 153, 0.35) 0px, transparent 50%), linear-gradient(135deg, #090d16 0%, #1e1b4b 55%, #31103f 100%)',
    preview: 'linear-gradient(135deg, #090d16, #7c3aed, #db2777)',
  },
];

function makeAvatarSvg(bg1: string, bg2: string, emoji: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="160" height="160" rx="80" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-size="76">${emoji}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

export const PRESET_AVATARS: Array<{ id: string; label: string; url: string }> = [
  { id: 'cat', label: 'Mèo', url: makeAvatarSvg('#3b82f6', '#06b6d4', '🐱') },
  { id: 'fox', label: 'Cáo', url: makeAvatarSvg('#f97316', '#f43f5e', '🦊') },
  { id: 'panda', label: 'Gấu trúc', url: makeAvatarSvg('#10b981', '#14b8a6', '🐼') },
  { id: 'owl', label: 'Cú mèo', url: makeAvatarSvg('#8b5cf6', '#6366f1', '🦉') },
  { id: 'astronaut', label: 'Phi hành gia', url: makeAvatarSvg('#0f172a', '#2563eb', '🧑‍🚀') },
  { id: 'spark', label: 'Ngôi sao', url: makeAvatarSvg('#ec4899', '#a855f7', '🌟') },
  { id: 'plant', label: 'Mầm xanh', url: makeAvatarSvg('#22c55e', '#0d9488', '🌱') },
  { id: 'gem', label: 'Kim cương', url: makeAvatarSvg('#0ea5e9', '#6366f1', '💎') },
];
