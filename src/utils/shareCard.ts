export async function downloadSerenityCardImage(title: string, quote: string): Promise<boolean> {
  try {
    const size = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Background gradient matching Nesmat Al Hayat palette (#355C4A -> #26332D)
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#355C4A');
    grad.addColorStop(0.55, '#2E4F3F');
    grad.addColorStop(1, '#26332D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle soft accent circles
    ctx.fillStyle = 'rgba(143, 175, 154, 0.10)';
    ctx.beginPath();
    ctx.arc(180, 200, 260, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(920, 880, 300, 0, Math.PI * 2);
    ctx.fill();

    // Inner hairline frame
    ctx.strokeStyle = 'rgba(247, 243, 234, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, size - 112, size - 112);

    // Header label
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#D7E6DC';
    ctx.font = 'bold 34px Tajawal, sans-serif';
    ctx.fillText(title, size / 2, 180);

    // Wrapped Arabic Quote
    ctx.fillStyle = '#F7F3EA';
    ctx.font = 'bold 46px Tajawal, sans-serif';
    const maxWidth = 820;
    const lineHeight = 76;
    const words = quote.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);

    const totalTextHeight = lines.length * lineHeight;
    let startY = (size - totalTextHeight) / 2 + 24;
    for (const line of lines) {
      ctx.fillText(line, size / 2, startY);
      startY += lineHeight;
    }

    // Footer brand signature
    ctx.fillStyle = 'rgba(247, 243, 234, 0.78)';
    ctx.font = '600 28px Tajawal, sans-serif';
    ctx.fillText('نسمة الحياة · مساحة آمنة تفهمك وتساندك', size / 2, size - 130);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return false;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nesma_alhayat_card_${Date.now()}.png`;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  } catch (err) {
    console.error('Failed to render serenity card:', err);
    return false;
  }
}

export async function copySerenityText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(`${text}\n\n— نسمة الحياة`);
    return true;
  } catch {
    return false;
  }
}
