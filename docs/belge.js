// Katılım belgesini kişinin kendi tarayıcısında çizer. Bilgiler başka bir yere gönderilmez.
const documentSize = {width: 1684, height: 1190, scale: 1.5};

// Küçük harfle yazılan adın baş harflerini büyütür. Diğer harfler kişinin yazdığı gibi kalır.
const properName = text => String(text).trim().replace(/\s+/g, " ")
  .replace(/(^|[\s.-])(\p{Ll})/gu, (all, before, letter) => before + letter.toLocaleUpperCase("tr"));

async function drawDocument({name, title, teacher, date}) {
  const {width, height, scale} = documentSize;
  const load = src => new Promise((resolve, reject) => {
    const image = new Image();
    // Sayfa başka adreste açılsa da çizim indirilebilir kalsın.
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(Error("Belge hazırlanamadı. İnternet bağlantınızı kontrol edip yeniden deneyin."));
    image.src = src;
  });
  // Türkçe harfler ayrı yazı tipi dosyasındadır, ikisi de yüklenmeden çizme.
  const letters = "Aa Şşğıİ";
  const [book, logo] = await Promise.all([load("art/book.webp"), load("logo.webp"),
    ...["600 80px Source", "500 29px Manrope", "700 29px Manrope"].map(font => document.fonts.load(font, letters))]);

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const pen = canvas.getContext("2d");
  pen.scale(scale, scale);
  const serif = size => "600 " + size + "px Source, serif";
  const sans = (size, weight = 500) => weight + " " + size + "px Manrope, sans-serif";
  const setFont = (font, spacing = 0) => {
    pen.font = font;
    // Eski tarayıcılar harf aralığını desteklemez, yazı o zaman biraz geniş durur.
    if ("letterSpacing" in pen) pen.letterSpacing = spacing + "px";
  };
  const write = (text, x, y, color) => {
    pen.fillStyle = color;
    pen.fillText(text, x, y);
  };
  const wrap = (text, limit) => {
    const lines = [""];
    for (const word of text.split(" ")) {
      const next = (lines.at(-1) + " " + word).trim();
      if (lines.at(-1) && pen.measureText(next).width > limit) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    return lines;
  };
  // Metin istenen satır sayısına sığana kadar küçülür, satırların uzunluğu dengelenir.
  const fit = (text, limit, count, size, font) => {
    for (; ; size--) {
      setFont(font(size), font === serif ? -size * .018 : 0);
      let lines = wrap(text, limit);
      const fits = lines.length <= count && lines.every(line => pen.measureText(line).width <= limit);
      if (!fits && size > 18) continue;
      for (let narrow = limit; lines.length > 1 && narrow > limit / 2; narrow -= 10) {
        const next = wrap(text, narrow);
        if (next.length !== lines.length || next.some(line => pen.measureText(line).width > narrow)) break;
        lines = next;
      }
      return {lines, size};
    }
  };

  pen.fillStyle = "#fdfaf3";
  pen.fillRect(0, 0, width, height);

  // Üstteki ince altın ve turkuaz çizgiler
  const gold = pen.createLinearGradient(560, 0, width, 0);
  gold.addColorStop(0, "#c98f3a");
  gold.addColorStop(.5, "#e3b768");
  gold.addColorStop(1, "#1f8f86");
  pen.strokeStyle = gold;
  pen.lineWidth = 1;
  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    pen.globalAlpha = .6 * (.2 + .55 * Math.sin(Math.PI * t));
    pen.beginPath();
    for (let step = 0; step <= 48; step++) {
      const u = step / 48;
      const y = 34 + 38 * Math.sin(u * 5.6 + 2.4 + t * 1.4) * (1 - .5 * t) + t * 40 * Math.cos(u * 3.7 + 1.2);
      pen.lineTo(560 + u * (width - 560), y * .75);
    }
    pen.stroke();
  }
  pen.globalAlpha = 1;

  // Soldaki koyu bölüm
  const night = pen.createLinearGradient(0, 0, 0, height);
  night.addColorStop(0, "#04182a");
  night.addColorStop(.55, "#062b3d");
  night.addColorStop(1, "#03121f");
  pen.fillStyle = night;
  pen.fillRect(0, 0, 560, height);
  const layer = document.createElement("canvas");
  layer.width = 1080 * scale;
  layer.height = Math.round(layer.width * book.naturalHeight / book.naturalWidth);
  const soft = layer.getContext("2d");
  soft.drawImage(book, 0, 0, layer.width, layer.height);
  const fade = soft.createLinearGradient(0, 0, 0, layer.height);
  for (const [stop, alpha] of [[.02, 0], [.18, 1], [.78, 1], [.92, 0]]) fade.addColorStop(stop, "rgba(0,0,0," + alpha + ")");
  soft.globalCompositeOperation = "destination-in";
  soft.fillStyle = fade;
  soft.fillRect(0, 0, layer.width, layer.height);
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, 560, height);
  pen.clip();
  pen.globalCompositeOperation = "lighten";
  pen.drawImage(layer, -292, 296, 1080, layer.height / scale);
  pen.restore();
  pen.save();
  pen.beginPath();
  pen.arc(280, 196, 112, 0, Math.PI * 2);
  pen.clip();
  pen.drawImage(logo, 168, 84, 224, 224);
  pen.restore();
  pen.strokeStyle = "#f3c77f";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(280, 196, 113, 0, Math.PI * 2);
  pen.stroke();
  pen.textAlign = "center";
  setFont(serif(76), -2.3);
  write("Kafa Kafaya", 280, 1018, "#f5cd8b");
  setFont(serif(32));
  write("Farklı kafalar,", 280, 1076, "#a5f0e2");
  write("ortak fikirler.", 280, 1117, "#a5f0e2");

  // Sağdaki yazılar
  const left = 642;
  const room = 960;
  pen.textAlign = "left";
  setFont(serif(112), -3.4);
  write("Katılım Belgesi", left, 258, "#0a2135");
  write(fit(properName(name), room, 1, 80, serif).lines[0], left, 416, "#97630f");
  pen.fillStyle = "#d9ae69";
  pen.fillRect(left, 455, room, 3);

  const ink = "#33485a";
  const before = "Türkiye Proje Tabanlı Eğitim Topluluğunun düzenlediği ";
  setFont(sans(29));
  write(before, left, 524, ink);
  const mark = left + pen.measureText(before).width;
  setFont(sans(29, 700));
  write("Kafa Kafaya", mark, 524, "#0a2135");
  // Belge eğitimden önce de sonra da indirilir. Bu yüzden cümle iki durumda da doğrudur.
  write(fit("eğitimleri kapsamında " + (date ? date + " tarihli " : "") + "çevrim içi", room, 1, 29, sans).lines[0], left, 570, ink);
  const course = fit(title.replace(/ Eğitimi$/, ""), room, 2, 54, serif);
  let y = 590;
  for (const line of course.lines) write(line, left, y += course.size * 1.25, "#0d5c57");
  setFont(sans(29));
  write("eğitiminin katılımcısıdır. Katkısı ve ilgisi için teşekkür ederiz.", left, y + 70, ink);

  const people = [["Türkiye Proje Tabanlı Eğitim Topluluğu", "Düzenleyen"]];
  if (teacher) people.unshift([properName(teacher), "Eğitmen"]);
  people.forEach(([person, role], i) => {
    const x = left + i * 502;
    pen.fillStyle = "#cfd3d3";
    pen.fillRect(x, 994, 458, 2);
    let bottom = 1003;
    for (const line of fit(person, i || !teacher ? 320 : 458, 2, 25, size => sans(size, 700)).lines) write(line, x, bottom += 34, "#0a2135");
    setFont(sans(21, 550));
    write(role, x, bottom + 34, "#51677a");
  });

  const image = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .92));
  return {image, pdf: await imageToPdf(image, canvas.width, canvas.height)};
}

// Resmi tek sayfalık, yatay A4 bir PDF dosyasına koyar.
async function imageToPdf(image, width, height) {
  const page = [841.89, 595.28];
  const content = "q " + page[0] + " 0 0 " + page[1] + " 0 0 cm /Belge Do Q";
  const parts = ["%PDF-1.4\n"];
  const offsets = [];
  const objects = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    ["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + page.join(" ") + "] /Contents 4 0 R /Resources << /XObject << /Belge 5 0 R >> >> >>"],
    ["<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream"],
    ["<< /Type /XObject /Subtype /Image /Width " + width + " /Height " + height +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + image.size + " >>\nstream\n", image, "\nendstream"]
  ];
  const length = () => parts.reduce((total, part) => total + (part.size ?? part.length), 0);
  objects.forEach((object, i) => {
    offsets.push(length());
    parts.push((i + 1) + " 0 obj\n", ...object, "\nendobj\n");
  });
  const start = length();
  parts.push("xref\n0 6\n0000000000 65535 f \n" + offsets.map(offset => String(offset).padStart(10, "0") + " 00000 n \n").join("") +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + start + "\n%%EOF\n");
  return new Blob(parts, {type: "application/pdf"});
}
