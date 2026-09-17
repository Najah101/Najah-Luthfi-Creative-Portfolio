export class HalftoneText {
  /**
   * @param {Object} options
   * @param {string|Array} options.text - Array of line objects { text, font, yOffset }
   * @param {string} options.color - Hex or rgba color
   * @param {number} options.dotSize - Size of the halftone cell/grid in pixels
   * @param {number} options.blur - How far the dots bleed outside the text boundaries
   * @param {number} options.resolution - Canvas resolution multiplier
   */
  constructor(options = {}) {
    this.text = options.text || [];
    this.font = options.font || '900 150px serif';
    this.color = options.color || '#FFDE00';
    this.dotSize = options.dotSize || 6;
    this.blur = options.blur || 25;
    this.resolution = options.resolution || 2;
    
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
  }

  render() {
    const lines = Array.isArray(this.text) ? this.text : [{ text: this.text, font: this.font, yOffset: 0 }];

    const measureCanvas = document.createElement('canvas');
    const measureCtx = measureCanvas.getContext('2d');
    
    let totalWidth = 0;
    let totalHeight = 0;
    
    // 1. Measure text
    lines.forEach(line => {
       measureCtx.font = line.font || this.font;
       const metrics = measureCtx.measureText(line.text);
       const width = Math.ceil(metrics.width);
       if (width > totalWidth) totalWidth = width;
       
       const height = (metrics.actualBoundingBoxAscent || 150) + 
                      (metrics.actualBoundingBoxDescent || 50);
       if (line.yOffset + height > totalHeight) {
          totalHeight = line.yOffset + height;
       }
    });
    
    // Generous padding for the blur bleed so dots don't clip at the canvas edge
    // Blur spreads out about 3x its radius, so pad by 4x to be safe
    const pad = this.blur * 4;
    const width = totalWidth + pad * 2;
    const height = totalHeight + pad * 2;
    
    this.canvas.width = width * this.resolution;
    this.canvas.height = height * this.resolution;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    
    // 2. Draw blurred base text
    const blurCanvas = document.createElement('canvas');
    blurCanvas.width = this.canvas.width;
    blurCanvas.height = this.canvas.height;
    const blurCtx = blurCanvas.getContext('2d', { willReadFrequently: true });
    
    blurCtx.fillStyle = '#000'; // Draw black to sample alpha easily
    blurCtx.textAlign = 'center';
    blurCtx.textBaseline = 'alphabetic';
    
    // Native canvas blur - creates the soft edges that will become shrinking dots!
    blurCtx.filter = `blur(${this.blur * this.resolution}px)`;
    
    const centerX = blurCanvas.width / 2;
    
    lines.forEach(line => {
       const lineFont = line.font || this.font;
       blurCtx.font = lineFont.replace(/\d+(?:\.\d+)?px/, (match) => `${parseFloat(match) * this.resolution}px`);
       
       const metrics = blurCtx.measureText(line.text);
       const ascent = metrics.actualBoundingBoxAscent || 150 * this.resolution;
       const baselineY = pad * this.resolution + (line.yOffset * this.resolution) + ascent;
       
       blurCtx.fillText(line.text, centerX, baselineY);
    });

    // 3. Halftone sampling pass
    const imageData = blurCtx.getImageData(0, 0, blurCanvas.width, blurCanvas.height);
    const data = imageData.data;
    
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.fillStyle = this.color;
    
    const density = this.dotSize * this.resolution;
    const maxRadius = density * 0.70; // 0.7 allows dots to slightly merge in solid areas
    
    for (let y = 0; y < blurCanvas.height; y += density) {
      for (let x = 0; x < blurCanvas.width; x += density) {
        // Sample center of cell
        const sampleX = Math.min(Math.floor(x + density / 2), blurCanvas.width - 1);
        const sampleY = Math.min(Math.floor(y + density / 2), blurCanvas.height - 1);
        const index = (sampleY * blurCanvas.width + sampleX) * 4;
        
        // Alpha determines the intensity of the dot
        const alpha = data[index + 3];
        
        if (alpha > 3) {
          const intensity = alpha / 255;
          // Math.sqrt gives visually accurate linear area scaling
          const radius = maxRadius * Math.sqrt(intensity);
          
          if (radius >= 0.5) { // allow subpixel dots for smooth fade
             const drawX = x + density / 2;
             const drawY = y + density / 2;
             
             this.ctx.beginPath();
             this.ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
             this.ctx.fill();
          }
        }
      }
    }
    
    return this.canvas;
  }
}
