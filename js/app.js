(() => {
  const canvas = document.getElementById('designCanvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  // فونت یکسان برنامه و نوشته‌های روی شیشه
  if (!document.getElementById('iranSansWebFontStyle')) {
    const fontStyle = document.createElement('style');
    fontStyle.id = 'iranSansWebFontStyle';
    fontStyle.textContent = `
      @font-face {
        font-family: "IRANSansWeb";
        src: url("./fonts/IRANSansWeb-Medium.ttf") format("truetype");
        font-weight: 500;
        font-style: normal;
        font-display: swap;
      }
      body {
        font-family: "IRANSansWeb", Tahoma, Arial, sans-serif;
        background: var(--bg);
        color: var(--ink);
        font-size: 13px;
      }
    `;
    document.head.appendChild(fontStyle);
  }
  canvas.style.touchAction = 'none';
  const state = {
    width: 1000, height: 1000, count: 1, shape: 'rectangle', zoom: 1, sideFrames: [],
    mullions: [], horizontalMullions: [], openings: [],
    openDirection: 'left', openingType: 'single',
    selected: null, tool: 'select', nextId: 1,
    history: [], future: [], drag: null,
    frame: 60, sashFrame: 70, mullionWidth: 50, glassBorder: 17.5,
    frameType: 'فریم معمولی',
    frameRekoub: 'خیر',
    mullionType: 'مولین اصلی',
    panelType: 'پنل معمولی',
    glassType: '۴ + ۱۲ + ۴ ساده',
    glassColor: '#8bd9f7',
    meshType: 'بدون توری',
    beadType: 'زهوار تک‌حالته',
    selectedPart: null,
    panelHighlight: false,
    dimensionColor: '#000',
    previewMullion: null,
    dimensionFontSize: 60,
    dimensionFontWeight: 'bold',
    dimensionFontFamily: 'IRANSansWeb, Tahoma, Arial, sans-serif',
    dimensionFontWeight: '500',
    panX: 0, panY: 0,
    openingLineColor: '#1672f9',
    panels: [],
  };
  const frameOptions = [
    { name: 'فریم معمولی پنجره', size: 60 },
    { name: 'فریم درب چاق', size: 80 },
    { name: 'سوپر فریم', size: 70 },
    { name: 'فریم بازسازی', size: 90 },
    { name: 'فریم پهن', size: 100 }
  ];
  const glassOptions = [
    { name: '۴ + ۱۲ + ۴ ساده', color: '#8bd9f7' },
    { name: 'شیشه دودی', color: '#65717e' },
    { name: 'شیشه برنز', color: '#a87950' },
    { name: 'شیشه آبی', color: '#429bd2' },
    { name: 'شیشه سبز', color: '#71b99a' },
    { name: 'شیشه رفلکس', color: '#b4d8e7' }
  ];
  const meshOptions = ['بدون توری', 'توری پلیسه', 'توری ثابت'];
  const beadOptions = ['زهوار تک‌حالته', 'زهوار دوحالته', 'زهوار سه‌حالته'];
  const rekoubOptions = ['خیر', 'رکوب 40', 'رکوب 60'];
  const sashOptions = ['سش پنجره', 'سش در'];
  const hardwareOptions = ['یراق معمولی', 'یراق دوحالته', 'یراق کشویی', 'یراق فولکس واگنی', 'یراق فرانسوی'];
  const hardwareTypeOptions = ['استاندارد', 'سنگین', 'مخفی'];
  const lockOptions = ['نرمال', 'سرویسی', 'سرویسی یا توپی', 'قفل پنجره‌ای دوطرفه', 'قفل پنجره روی درب بیرون بازشو', 'قفل پنجره روی درب داخل بازشو'];
  const mullionOptions = ['مولین اصلی', 'مولین متحرک'];
  const panelTypeOptions = ['پنل معمولی', 'پنل دکوراتیو', 'پنل ساندویچی'];
  const shapeNames = {
    triangle: 'مثلث', 'triangle-inverted': 'مثلث وارونه',
    circle: 'دایره', ellipse: 'بیضی', trapezoid: 'ذوزنقه',
    'trapezoid-inverted': 'ذوزنقه وارونه', parallelogram: 'متوازی‌الاضلاع',
    'parallelogram-inverted': 'متوازی‌الاضلاع وارونه', rhombus: 'لوزی',
    pentagon: 'پنج‌ضلعی', hexagon: 'شش‌ضلعی', heptagon: 'هفت‌ضلعی',
    octagon: 'هشت‌ضلعی'
  };
  const dimensionLabels = [];
  // لمسِ بازکننده فرم نباید بعد از جابه‌جایی صفحه روی دکمه‌های خود فرم کلیک کند.
  let suppressDimensionOpeningClick = false;
  let suppressDimensionOpeningClickTimer = null;
  function openDimensionEditor(type, index = null, value = 0) {
    let dialog = $('dimensionDialog');
    if (!dialog) {
      document.body.insertAdjacentHTML('beforeend', `
      <dialog id="dimensionDialog" class="tool-dialog dimension-dialog">
          <form id="dimensionForm">
            <div class="dialog-header">
              <h2 id="dimensionTitle">ویرایش اندازه</h2>
              <button type="button" class="close-dialog" id="cancelDimension">×</button>
            </div>
            <div class="wd-form-grid">
              <div class="wd-form-line">
                <label class="wd-form-label" for="dimensionValue">مقدار جدید (سانتی‌متر)</label>
                <input id="dimensionValue" class="wd-input-box" type="text"
                  inputmode="none" autocomplete="off" readonly required>
                <div class="numeric-keyboard" id="numericKeyboard">
                  <button type="button" data-num="1">۱</button>
                  <button type="button" data-num="2">۲</button>
                  <button type="button" data-num="3">۳</button>
                  <button type="button" data-num="4">۴</button>
                  <button type="button" data-num="5">۵</button>
                  <button type="button" data-num="6">۶</button>
                  <button type="button" data-num="7">۷</button>
                  <button type="button" data-num="8">۸</button>
                  <button type="button" data-num="9">۹</button>
                  <button type="button" data-action="clear">پاک کردن کامل</button>
                  <button type="button" data-num="0">۰</button>
                  <button type="button" data-action="backspace"><i class="fa-regular fa-circle-xmark"></i></button>
                </div>
              </div>
            </div>
            <div class="dialog-actions">
              <button type="button" id="cancelDimensionBtn">انصراف</button>
              <button type="submit" class="primary">تغییر</button>
            </div>
          </form>
        </dialog>
      `);
      dialog = $('dimensionDialog');
      $('cancelDimension').addEventListener('click', () => {
        $('dimensionDialog').close();
      });
      $('cancelDimensionBtn').addEventListener('click', () => {
        $('dimensionDialog').close();
      });
      $('numericKeyboard').addEventListener('click', e => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const input = $('dimensionValue');
        if (btn.dataset.num !== undefined) {
          input.value += btn.dataset.num;
        } else if (btn.dataset.action === 'clear') {
          input.value = '';
        } else if (btn.dataset.action === 'backspace') {
          input.value = input.value.slice(0, -1);
        }
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      $('dimensionForm').addEventListener('submit', e => {
        e.preventDefault();
        const newValue = Number($('dimensionValue').value);
        const edit = state.editingDimension;
        if (!edit || !Number.isFinite(newValue) || newValue < 200 || newValue > 6000) {
          showMessage('عرض، ارتفاع یا اندازه باید بین ۲۰۰ تا ۶۰۰۰ سانتی‌متر باشد.', 'error');
          return;
        }
        saveHistory();
        if (edit.type === 'width') {
          state.width = newValue;
        } else if (edit.type === 'height') {
          state.height = newValue;
        } else if (edit.type === 'column' || edit.type === 'row') {
          // فاصله‌ها در واحد واقعی محاسبه می‌شوند تا خطای اعشاری باعث ثبت ۱۹۹ نشود.
          const vertical = edit.type === 'column';
          const items = [...(vertical ? state.mullions : state.horizontalMullions)]
            .sort((a, b) => a.pos - b.pos);
          const dimension = Number(vertical ? state.width : state.height);
          const bounds = [0, ...items.map(m => Number(m.pos) * dimension), dimension];
          const i = Number(edit.index);
          const minGap = 200;

          if (!Number.isInteger(i) || i < 0 || i > items.length ||
              (i === items.length && items.length === 0) || !(dimension > 0)) {
            state.history.pop();
            showMessage('خطا در تشخیص ستون یا ردیف انتخاب‌شده.', 'error');
            return;
          }

          let targetItem;
          let target;
          let min;
          let max;
          if (i < items.length) {
            targetItem = items[i];
            min = bounds[i] + minGap;
            max = bounds[i + 2] - minGap;
            target = Math.ceil((bounds[i] + newValue) * 1e6) / 1e6;
          } else {
            targetItem = items[i - 1];
            min = bounds[i - 1] + minGap;
            max = dimension - minGap;
            target = Math.floor((dimension - newValue) * 1e6) / 1e6;
          }

          const epsilon = 1e-7;
          if (min > max + epsilon || target < min - epsilon || target > max + epsilon) {
            state.history.pop();
            showMessage(vertical
              ? 'فضای کافی برای تغییر این ستون وجود ندارد. حداقل فاصله مجاز ۲۰۰ سانتی‌متر است.'
              : 'فضای کافی برای تغییر این ردیف وجود ندارد. حداقل فاصله مجاز ۲۰۰ سانتی‌متر است.', 'error');
            return;
          }
          // مقدار ورودیِ صحیح، بدون گرد کردن یا کم شدن یک واحد ذخیره می‌شود.
          targetItem.pos = target / dimension;
        }
        state.editingDimension = null;
        $('dimensionDialog').close();
        syncInputs();
        draw();
      });
    }
    state.editingDimension = { type, index };
    $('dimensionTitle').textContent = {
      width: 'ویرایش عرض کل',
      height: 'ویرایش ارتفاع کل',
      column: 'ویرایش عرض ستون',
      row: 'ویرایش ارتفاع ردیف'
    }[type] || 'ویرایش اندازه';
    $('dimensionValue').value = Math.round(value);
    activePointers.clear();
    panStart = null;
    pinchStart = null;
    state.drag = null;
    if (!dialog.open) {
      suppressDimensionOpeningClick = true;
      if (suppressDimensionOpeningClickTimer) clearTimeout(suppressDimensionOpeningClickTimer);
      suppressDimensionOpeningClickTimer = setTimeout(() => {
        suppressDimensionOpeningClick = false;
        suppressDimensionOpeningClickTimer = null;
      }, 800);
      dialog.showModal();
    }
    $('dimensionValue').focus();
  }
  // در موبایل ممکن است کلیکِ ناشی از همان لمس، پس از باز شدن فرم به دکمه لغو برسد.
  // آن کلیک فقط یک‌بار در مرحله capture خنثی می‌شود؛ لمس بعدی کاربر عادی است.
  document.addEventListener('click', function (e) {
    if (!suppressDimensionOpeningClick || e.detail === 0) return;
    suppressDimensionOpeningClick = false;
    if (suppressDimensionOpeningClickTimer) clearTimeout(suppressDimensionOpeningClickTimer);
    suppressDimensionOpeningClickTimer = null;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }, true);
  document.addEventListener('click', function (e) {
    const dialog = $('dimensionDialog');
    if (dialog?.open && e.target === dialog) {
      dialog.close();
    }
  });
  function dimensionText(value, x, y, size, type, index = null) {
    text(en(value), x, y, size);
    dimensionLabels.push({
      x, y, type, index,
      value: Number(en(value)),
      radius: Math.max(16, size)
    });
  }
  function en(value) {
    return String(value)
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  }
  const fa = n => String(Math.round(n)).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  // اندازه‌های خطوط آبی فقط با گام‌های ۵ سانتی‌متر نمایش داده می‌شوند.
  const roundDimensionToFive = value => Math.max(0, Math.round((Number(value || 0) + 1e-7) / 5) * 5);
  // در موبایل، اندازه نوشته‌ها و اجزای اندازه‌گذاری با بزرگ‌شدن عرض یا ارتفاع کوچک می‌شود.
  // در اندازه ۱۰۰۰×۱۰۰۰ مقدار پایه بدون تغییر می‌ماند.
  const getMobileDimensionScale = isMobile => isMobile
    ? Math.max(0.55, Math.sqrt(1000 / Math.max(1000, Number(state.width) || 1000, Number(state.height) || 1000)))
    : 1;
  const clone = value => JSON.parse(JSON.stringify(value));
  function snapshot() {
    return {
      width: state.width,
      height: state.height,
      count: state.count,
      shape: state.shape || 'rectangle',
      mullions: clone(state.mullions),
      horizontalMullions: clone(state.horizontalMullions),
      openings: clone(state.openings),
      panels: clone(state.panels),
      selected: clone(state.selected),
      nextId: state.nextId,
      frame: state.frame,
      mullionWidth: state.mullionWidth,
      frameType: state.frameType,
      frameRekoub: state.frameRekoub,
      mullionType: state.mullionType,
      panelType: state.panelType,
      glassType: state.glassType,
      glassColor: state.glassColor,
      meshType: state.meshType,
      beadType: state.beadType,
      selectedPart: state.selectedPart,
      sideFrames: clone(state.sideFrames),
      zoom: state.zoom,
      panX: state.panX,
      panY: state.panY,
      sashFrame: state.sashFrame,
      glassBorder: state.glassBorder,
      openingType: state.openingType,
      openDirection: state.openDirection,
      toolCount: state.toolCount,
      panels: clone(state.panels),
    };
  }
  function saveHistory() {
    state.history.push(snapshot());
    if (state.history.length > 80) state.history.shift();
    state.future = [];
  }
  function restore(s) {
    Object.assign(state, clone(s));
    state.drag = null;
    renderSettings();
    syncInputs();
    draw();
  }
  function updateHistoryButtons() {
    const undoBtn = $('undoBtn');
    const redoBtn = $('redoBtn');
    if (undoBtn) {
      undoBtn.disabled = state.history.length === 0;
    }
    if (redoBtn) {
      redoBtn.disabled = state.future.length === 0;
    }
  }
  function saveHistory() {
    state.history.push(snapshot());
    if (state.history.length > 80) {
      state.history.shift();
    }
    state.future = [];
    updateHistoryButtons();
  }
  function restore(s) {
    Object.assign(state, clone(s));
    state.drag = null;
    renderSettings();
    syncInputs();
    draw();
    updateHistoryButtons();
  }
  function updateHistoryButtons() {
    const undoBtn = $('undoBtn');
    const redoBtn = $('redoBtn');
    if (undoBtn) {
      undoBtn.disabled = false;
      undoBtn.classList.toggle(
        'history-disabled',
        state.history.length === 0
      );
    }
    if (redoBtn) {
      redoBtn.disabled = false;
      redoBtn.classList.toggle(
        'history-disabled',
        state.future.length === 0
      );
    }
  }
  function undo() {
    if (state.history.length === 0) {
      showMessage(
        'امکانی برای بازگشت به مرحله قبل وجود ندارد.',
        'warning'
      );
      return;
    }
    state.future.push(snapshot());
    restore(state.history.pop());
    updateHistoryButtons();
  }
  function redo() {
    if (state.future.length === 0) {
      showMessage(
        'مرحله‌ای برای انجام مجدد وجود ندارد.',
        'warning'
      );
      return;
    }
    state.history.push(snapshot());
    restore(state.future.pop());
    updateHistoryButtons();
  }
  $('undoBtn').addEventListener('click', undo);
  $('redoBtn').addEventListener('click', redo);
  updateHistoryButtons();
  function resizeCanvas() {
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  function geom() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    // موبایل در حالت افقی هم از روی ضلع کوتاه‌تر تشخیص داده می‌شود.
    const isMobile = Math.min(w, h) <= 600;
    const isLandscapeMobile = isMobile && w > h;
    // محل فریم و خط اندازه‌گیری ارتفاع در سمت چپ ثابت می‌ماند.
    const padX = isMobile
      ? (isLandscapeMobile ? 48 : 62)
      : Math.min(125, Math.max(72, w * .14));
    // در حالت افقی فضای عمودی کمتر است؛ حاشیه بالا و پایین متناسب کوچک می‌شود.
    const padY = isMobile
      ? (isLandscapeMobile
          ? Math.min(82, Math.max(58, h * .18))
          : Math.min(250, Math.max(210, h * .28)))
      : Math.min(105, Math.max(64, h * .15));
    const side = state.sideFrames[0] || null;
    // عرض پروفیل رابط بین فریم اصلی و فریم کناری
    const gap = side ? (Number(side.connectorWidth) || 78) : 0;
    const totalWidth = side
      ? side.direction === 'right'
        ? state.width + gap + side.width
        : Math.max(state.width, side.width)
      : state.width;
    const totalHeight = side
      ? side.direction === 'bottom'
        ? state.height + gap + side.height
        : Math.max(state.height, side.height)
      : state.height;
    const fitScale = Math.min(
      (w - padX * 2) / (totalWidth + (isMobile ? 0 : 30)),
      (h - padY * 2) / (totalHeight + (isMobile ? 0 : 30))
    );
    // لبه چپ با مقیاس قبلی محاسبه و ثابت می‌شود؛ بزرگ‌شدن فقط به سمت راست است.
    const oldScale = Math.max(.01, fitScale * state.zoom * (isMobile ? 0.88 : 1));
    const leftAnchorX = (w - totalWidth * oldScale) / 2;
    // در موبایل فریم مربعی کمی بزرگ‌تر می‌شود؛ لبه چپ در جای قبلی می‌ماند.
    // بزرگ‌شدن فقط از سمت راست انجام می‌شود و نسبت عرض به ارتفاع تغییر نمی‌کند.
    const scale = Math.max(.01, fitScale * (isMobile ? (isLandscapeMobile ? 0.97 : 1.05) : 1) * state.zoom);
    const fw = state.width * scale;
    const fh = state.height * scale;
    const groupX = (isMobile ? leftAnchorX : (w - totalWidth * scale) / 2) + (state.panX || 0);
    const groupY = (h - totalHeight * scale) / 2 + (state.panY || 0);
    const x = groupX + (side && side.direction === 'bottom'
      ? (totalWidth - state.width) * scale / 2 : 0);
    const y = groupY + (side && side.direction === 'right'
      ? (totalHeight - state.height) * scale / 2 : 0);
    return {
      w, h, scale, x, y, fw, fh,
      t: Math.max(1, state.frame * scale),
      side: side ? {
        direction: side.direction,
        x: side.direction === 'right'
          ? x + fw + gap * scale
          : groupX + (totalWidth - side.width) * scale / 2,
        y: side.direction === 'bottom'
          ? y + fh + gap * scale
          : groupY + (totalHeight - side.height) * scale / 2,
        fw: side.width * scale,
        fh: side.height * scale,
        t: Math.max(1, state.frame * scale),
        scale,
        connector: {
          x: side.direction === 'right'
            ? x + fw
            : groupX + (totalWidth - side.width) * scale / 2,
          y: side.direction === 'bottom'
            ? y + fh
            : groupY + (totalHeight - side.height) * scale / 2,
          w: side.direction === 'right'
            ? gap * scale
            : side.width * scale,
          h: side.direction === 'bottom'
            ? gap * scale
            : side.height * scale
        }
      } : null
    };
  }
  function line(x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function text(s, x, y, size, align = 'center') {
    ctx.font = `${state.dimensionFontWeight} ${size}px ${state.dimensionFontFamily}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function wrapCanvasText(value, maxWidth) {
    const words = String(value).trim().split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    return lines;
  }
  function getInner() {
    const g = geom();
    return {
      x: g.x + g.t,
      y: g.y + g.t,
      w: Math.max(0, g.fw - 2 * g.t),
      h: Math.max(0, g.fh - 2 * g.t)
    };
  }
  function getOpeningBounds(o, inner) {
    const leftM = o.leftId == null ? null :
      state.mullions.find(m => m.id === o.leftId);
    const rightM = o.rightId == null ? null :
      state.mullions.find(m => m.id === o.rightId);
    const topM = o.topId == null ? null :
      state.horizontalMullions.find(m => m.id === o.topId);
    const bottomM = o.bottomId == null ? null :
      state.horizontalMullions.find(m => m.id === o.bottomId);
    const g = geom();
    const { x, y, fw, fh, t } = g;
    const leftPos = leftM ? leftM.pos : 0;
    const rightPos = rightM ? rightM.pos : 1;
    const topPos = topM ? topM.pos : 0;
    const bottomPos = bottomM ? bottomM.pos : 1;
    const mw = Math.max(3, state.mullionWidth * geom().scale);
    // مرز بازشو نیز از مرکز جدید مولین پیروی می‌کند تا قاب پنجره/در با مولین فاصله نگیرد.
    const startX = leftM ? x + leftPos * fw + mw * 0.3 : x + t * 0.98;
    const endX = rightM ? x + rightPos * fw - mw * 0.3 : x + fw - t * 0.98;
    const startY = topM ? y + topPos * fh + mw * 0.3 : y + t * 0.98;
    const endY = bottomM ? y + bottomPos * fh - mw * 0.3 : y + fh - t * 0.98;
    return {
      leftM, rightM, topM, bottomM,
      x: startX,
      y: startY,
      w: Math.max(0, endX - startX),
      h: Math.max(0, endY - startY)
    };
  }
  function ensureNestedChildren(item) {
    if (!item.children) item.children = {};
    item.children.mullions ||= [];
    item.children.horizontalMullions ||= [];
    item.children.openings ||= [];
    item.children.panels ||= [];
    return item.children;
  }
  function nestedCellAt(children, gp) {
    const vertical = [...(children.mullions || [])].sort((a, b) => a.pos - b.pos);
    const horizontal = [...(children.horizontalMullions || [])].sort((a, b) => a.pos - b.pos);
    const col = Math.max(0, vertical.findIndex(m => gp.x < m.pos) < 0
      ? vertical.length : vertical.findIndex(m => gp.x < m.pos));
    const row = Math.max(0, horizontal.findIndex(m => gp.y < m.pos) < 0
      ? horizontal.length : horizontal.findIndex(m => gp.y < m.pos));
    return {
      leftId: col === 0 ? null : vertical[col - 1].id,
      rightId: col === vertical.length ? null : vertical[col].id,
      topId: row === 0 ? null : horizontal[row - 1].id,
      bottomId: row === horizontal.length ? null : horizontal[row].id
    };
  }
  function nestedOpeningArea(o, area, scale) {
    const children = ensureNestedChildren(o);
    const leftM = children.mullions.find(m => m.id === o.leftId);
    const rightM = children.mullions.find(m => m.id === o.rightId);
    const topM = children.horizontalMullions.find(m => m.id === o.topId);
    const bottomM = children.horizontalMullions.find(m => m.id === o.bottomId);
    const left = area.x + (leftM ? leftM.pos : 0) * area.w;
    const right = area.x + (rightM ? rightM.pos : 1) * area.w;
    const top = area.y + (topM ? topM.pos : 0) * area.h;
    const bottom = area.y + (bottomM ? bottomM.pos : 1) * area.h;
    const ft = Math.max(2, state.sashFrame * scale * 0.55);
    const gb = Math.max(2, state.glassBorder * scale * 0.65);
    return {
      x: left + ft + gb,
      y: top + ft + gb,
      w: Math.max(0, right - left - 2 * (ft + gb)),
      h: Math.max(0, bottom - top - 2 * (ft + gb))
    };
  }
  function nestedContextAt(p) {
    const inner = getInner();
    const scale = geom().scale || 1;
    function descend(parent, area, depth) {
      if (depth > 8 || area.w <= 2 || area.h <= 2) return { parent, area };
      const children = ensureNestedChildren(parent);
      for (let i = children.openings.length - 1; i >= 0; i--) {
        const child = children.openings[i];
        const leftM = children.mullions.find(m => m.id === child.leftId);
        const rightM = children.mullions.find(m => m.id === child.rightId);
        const topM = children.horizontalMullions.find(m => m.id === child.topId);
        const bottomM = children.horizontalMullions.find(m => m.id === child.bottomId);
        const x = area.x + (leftM ? leftM.pos : 0) * area.w;
        const y = area.y + (topM ? topM.pos : 0) * area.h;
        const w = Math.max(0, ((rightM ? rightM.pos : 1) - (leftM ? leftM.pos : 0)) * area.w);
        const h = Math.max(0, ((bottomM ? bottomM.pos : 1) - (topM ? topM.pos : 0)) * area.h);
        const ft = Math.max(2, state.sashFrame * scale * 0.55);
        const gb = Math.max(2, state.glassBorder * scale * 0.65);
        const childArea = {
          x: x + ft + gb, y: y + ft + gb,
          w: Math.max(0, w - 2 * (ft + gb)), h: Math.max(0, h - 2 * (ft + gb))
        };
        if (p.x >= childArea.x && p.x <= childArea.x + childArea.w &&
          p.y >= childArea.y && p.y <= childArea.y + childArea.h) {
          return descend(child, childArea, depth + 1);
        }
      }
      return { parent, area };
    }
    for (let i = state.openings.length - 1; i >= 0; i--) {
      const o = state.openings[i];
      const b = getOpeningBounds(o, inner);
      const ft = Math.max(1, state.sashFrame * (o.isDoor ? 1.45 : 1) * scale);
      const gb = Math.max(1, state.glassBorder * scale);
      const overlap = Math.min(3, ft * 0.15);
      const ox = b.x - (!b.leftM ? overlap : 0);
      const oy = b.y - (!b.topM ? overlap : 0);
      const ow = b.w + (!b.leftM ? overlap : 0) + (!b.rightM ? overlap : 0);
      const oh = b.h + (!b.topM ? overlap : 0) + (!b.bottomM ? overlap : 0);
      const area = {
        x: ox + ft + gb, y: oy + ft + gb,
        w: Math.max(0, ow - 2 * (ft + gb)), h: Math.max(0, oh - 2 * (ft + gb))
      };
      if (p.x >= area.x && p.x <= area.x + area.w && p.y >= area.y && p.y <= area.y + area.h) {
        return descend(o, area, 0);
      }
    }
    return null;
  }
  function addNestedToolItem(tool, p, context) {
    if (!context) return false;
    const { parent, area } = context;
    if (!area.w || !area.h) return false;
    const children = ensureNestedChildren(parent);
    const gp = { x: (p.x - area.x) / area.w, y: (p.y - area.y) / area.h };
    const cell = nestedCellAt(children, gp);
    if (tool === 'opening' && !canPlaceOpeningInCell(
      cell, false, children.mullions, children.horizontalMullions,
      area.w / Math.max(0.01, geom().scale),
      area.h / Math.max(0.01, geom().scale)
    )) return true;
    const id = state.nextId++;
    if (tool === 'mullion' || tool === 'horizontalMullion') {
      const vertical = tool === 'mullion';
      const list = vertical ? children.mullions : children.horizontalMullions;
      const pos = vertical ? gp.x : gp.y;
      const bounds = vertical
        ? [0, ...children.mullions.map(m => m.pos).sort((a, b) => a - b), 1]
        : [0, ...children.horizontalMullions.map(m => m.pos).sort((a, b) => a - b), 1];
      const sorted = [...list].sort((a, b) => a.pos - b.pos);
      const index = sorted.findIndex(m => pos < m.pos);
      const lo = index < 0 ? bounds[bounds.length - 2] : bounds[index];
      const hi = index < 0 ? 1 : bounds[index + 1];
      const count = Math.max(1, Number(state.toolCount || 1));
      const initialVerticalLength = children.mullions.length;
      const initialHorizontalLength = children.horizontalMullions.length;
      const firstNestedId = state.nextId;
      for (let n = 1; n <= count; n++) {
        const item = { id: state.nextId++, pos: Math.max(lo + .025, Math.min(hi - .025, lo + (hi - lo) * n / (count + 1))) };
        if (vertical) {
          item.topId = cell.topId; item.bottomId = cell.bottomId;
          if (!canInsertMullion(children.mullions, item, 'vertical', children.horizontalMullions, area.w / Math.max(0.01, geom().scale))) {
            children.mullions.length = initialVerticalLength;
            children.horizontalMullions.length = initialHorizontalLength;
            state.nextId = firstNestedId;
            showMessage('محدودیت فاصله: فاصلهٔ خالص مولین تا فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد؛ فاصله تا مولین مجاور نیز نباید کمتر از ۲۰۰ سانتی‌متر شود.', 'error');
            return true;
          }
          children.mullions.push(item);
        } else {
          item.leftId = cell.leftId; item.rightId = cell.rightId;
          if (!canInsertMullion(children.horizontalMullions, item, 'horizontal', children.mullions, area.h / Math.max(0.01, geom().scale))) {
            children.mullions.length = initialVerticalLength;
            children.horizontalMullions.length = initialHorizontalLength;
            state.nextId = firstNestedId;
            showMessage('محدودیت فاصله: فاصلهٔ خالص مولین تا فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد؛ فاصله تا مولین مجاور نیز نباید کمتر از ۲۰۰ سانتی‌متر شود.', 'error');
            return true;
          }
          children.horizontalMullions.push(item);
        }
      }
    } else if (tool === 'verticalPanel' || tool === 'horizontalPanel') {
      children.panels.push({ ...cell, id, orientation: tool === 'verticalPanel' ? 'vertical' : 'horizontal' });
    } else if (tool === 'opening') {
      if (children.openings.some(o => o.leftId === cell.leftId && o.rightId === cell.rightId && o.topId === cell.topId && o.bottomId === cell.bottomId)) {
        $('status').textContent = 'این قسمت قبلاً بازشو دارد.';
        return true;
      }
      children.openings.push({ ...cell, id, direction: state.openDirection || 'left', openingType: state.openingType || 'single', fixed: state.openDirection === 'fixed', children: { mullions: [], horizontalMullions: [], openings: [], panels: [] } });
    } else {
      return false;
    }
    return true;
  }
  function pointInShape(p, x, y, w, h, inset = 0) {
    const type = state.shape || 'rectangle';
    if (type === 'rectangle') {
      return p.x >= x + inset && p.x <= x + w - inset &&
        p.y >= y + inset && p.y <= y + h - inset;
    }
    if (type === 'circle' || type === 'ellipse') {
      const rx = Math.max(1, w / 2 - inset);
      const ry = Math.max(1, h / 2 - inset);
      return ((p.x - (x + w / 2)) / rx) ** 2 +
        ((p.y - (y + h / 2)) / ry) ** 2 <= 1;
    }
    const pts = shapePoints(type, x, y, w, h, inset);
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if (((a.y > p.y) !== (b.y > p.y)) &&
        p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  function glassAt(p) {
    const g = geom();
    const inner = getInner();
    if (!inner.w || !inner.h ||
      !pointInShape(p, g.x, g.y, g.fw, g.fh, g.t)) return null;
    return {
      x: (p.x - inner.x) / inner.w,
      y: (p.y - inner.y) / inner.h
    };
  }
  function getCellAt(gp) {
    const vertical = state.mullions.filter(m => {
      const range = getMullionRange(m, 'vertical');
      return gp.y >= range.first - 0.0001 && gp.y <= range.last + 0.0001;
    }).sort((a, b) => a.pos - b.pos);
    const horizontal = state.horizontalMullions.filter(m => {
      const range = getMullionRange(m, 'horizontal');
      return gp.x >= range.first - 0.0001 && gp.x <= range.last + 0.0001;
    }).sort((a, b) => a.pos - b.pos);
    let col = vertical.findIndex(m => gp.x < m.pos);
    if (col === -1) col = vertical.length;
    let row = horizontal.findIndex(m => gp.y < m.pos);
    if (row === -1) row = horizontal.length;
    return {
      leftId: col === 0 ? null : vertical[col - 1].id,
      rightId: col === vertical.length ? null : vertical[col].id,
      topId: row === 0 ? null : horizontal[row - 1].id,
      bottomId: row === horizontal.length ? null : horizontal[row].id
    };
  }
  function splitFullSpanMullions() {
    const splitHorizontal = [];
    for (const m of state.horizontalMullions) {
      if (!m.fullSpan) { splitHorizontal.push(m); continue; }
      const crossings = state.mullions
        .filter(v => {
          const r = getMullionRange(v, 'vertical');
          return v.topId === m.id || v.bottomId === m.id ||
            (m.pos >= r.first - 0.0001 && m.pos <= r.last + 0.0001);
        })
        .sort((a, b) => a.pos - b.pos);
      const pieces = [null, ...crossings, null];
      for (let i = 0; i < pieces.length - 1; i++) {
        const piece = { ...m, id: i === 0 ? m.id : state.nextId++ };
        delete piece.fullSpan;
        delete piece.x1;
        delete piece.x2;
        piece.leftId = pieces[i]?.id ?? null;
        piece.rightId = pieces[i + 1]?.id ?? null;
        splitHorizontal.push(piece);
      }
    }
    state.horizontalMullions = splitHorizontal;

    const splitVertical = [];
    for (const m of state.mullions) {
      if (!m.fullSpan) { splitVertical.push(m); continue; }
      const crossings = state.horizontalMullions
        .filter(h => {
          const r = getMullionRange(h, 'horizontal');
          return h.leftId === m.id || h.rightId === m.id ||
            (m.pos >= r.first - 0.0001 && m.pos <= r.last + 0.0001);
        })
        .sort((a, b) => a.pos - b.pos);
      const pieces = [null, ...crossings, null];
      for (let i = 0; i < pieces.length - 1; i++) {
        const piece = { ...m, id: i === 0 ? m.id : state.nextId++ };
        delete piece.fullSpan;
        delete piece.y1;
        delete piece.y2;
        piece.topId = pieces[i]?.id ?? null;
        piece.bottomId = pieces[i + 1]?.id ?? null;
        splitVertical.push(piece);
      }
    }
    state.mullions = splitVertical;
    state.mullions.sort((a, b) => a.pos - b.pos || a.id - b.id);
    state.horizontalMullions.sort((a, b) => a.pos - b.pos || a.id - b.id);
  }
  function getMullionRange(m, axis) {
    if (m?.fullSpan) return { first: 0, last: 1 };
    const vertical = axis === 'vertical';
    const firstKey = vertical ? 'topId' : 'leftId';
    const lastKey = vertical ? 'bottomId' : 'rightId';
    const list = vertical ? state.horizontalMullions : state.mullions;
    const oldFirst = vertical ? 'y1' : 'x1';
    const oldLast = vertical ? 'y2' : 'x2';
    const firstItem = m[firstKey] == null ? null : list.find(v => v.id === m[firstKey]);
    const lastItem = m[lastKey] == null ? null : list.find(v => v.id === m[lastKey]);
    const first = firstItem ? Number(firstItem.pos) :
      (Number.isFinite(m[oldFirst]) ? Number(m[oldFirst]) : 0);
    const last = lastItem ? Number(lastItem.pos) :
      (Number.isFinite(m[oldLast]) ? Number(m[oldLast]) : 1);
    const inner = getInner();
    const g = geom();
    const halfRatio = Math.max(3, state.mullionWidth * g.scale) / 2 /
      Math.max(1, vertical ? inner.h : inner.w);
    let low, high;
    if (first <= last) {
      low = first + (firstItem ? halfRatio : 0);
      high = last - (lastItem ? halfRatio : 0);
    } else {
      low = last + (lastItem ? halfRatio : 0);
      high = first - (firstItem ? halfRatio : 0);
    }
    return { first: Math.max(0, Math.min(1, low)), last: Math.max(0, Math.min(1, high)) };
  }
  // فقط برای شکل‌های غیرمستطیلی که شیشه با چندضلعی clip می‌شود نگه داشته شده‌اند.
  // مسیر مستطیلی و مدال سه‌بعدی دیگر از این شرط‌ها برای ساخت شیشه استفاده نمی‌کنند.
  function verticalMullionCoversRow(m, top, bottom) {
    if (!m) return false;
    const range = getMullionRange(m, 'vertical');
    const middle = (top + bottom) / 2;
    return middle >= range.first - 0.0001 && middle <= range.last + 0.0001;
  }
  function horizontalMullionCoversColumn(m, left, right) {
    if (!m) return false;
    const range = getMullionRange(m, 'horizontal');
    const middle = (left + right) / 2;
    return middle >= range.first - 0.0001 && middle <= range.last + 0.0001;
  }
  function sameCell(a, b) {
    return a.leftId === b.leftId &&
      a.rightId === b.rightId &&
      a.topId === b.topId &&
      a.bottomId === b.bottomId;
  }
  function hasPanelInCell(cell) {
    return state.panels.some(panel => sameCell(panel, cell));
  }
  function blockOccupiedCell(message = 'این قسمت قبلاً پنل دارد و امکان افزودن آیتم جدید وجود ندارد.') {
    showMessage(message, 'error');
    state.tool = 'select';
    state.selected = null;
    state.selectedPart = null;
    canvas.style.cursor = 'default';
    draw();
  }
  // حداقل ابعاد خالص دهانه برای نصب پنجره و درب
  function getOpeningCellClearance(cell, mullions = state.mullions, horizontalMullions = state.horizontalMullions, width = state.width, height = state.height) {
    const left = cell.leftId == null ? null : mullions.find(m => m.id === cell.leftId);
    const right = cell.rightId == null ? null : mullions.find(m => m.id === cell.rightId);
    const top = cell.topId == null ? null : horizontalMullions.find(m => m.id === cell.topId);
    const bottom = cell.bottomId == null ? null : horizontalMullions.find(m => m.id === cell.bottomId);
    const x1 = left ? Number(left.pos) : 0;
    const x2 = right ? Number(right.pos) : 1;
    const y1 = top ? Number(top.pos) : 0;
    const y2 = bottom ? Number(bottom.pos) : 1;
    return {
      width: Math.max(0, (x2 - x1) * Number(width || 0)),
      height: Math.max(0, (y2 - y1) * Number(height || 0))
    };
  }
  function canPlaceOpeningInCell(cell, isDoor = false, mullions = state.mullions, horizontalMullions = state.horizontalMullions, width = state.width, height = state.height) {
    const minimum = isDoor ? 300 : 250;
    const clearance = getOpeningCellClearance(cell, mullions, horizontalMullions, width, height);
    if (clearance.width >= minimum && clearance.height >= minimum) return true;
    showMessage(
      isDoor
        ? 'محدودیت نصب درب: فاصلهٔ خالص دهانه تا فریم اصلی یا مولین مجاور باید در هر دو بُعد حداقل ۳۰۰ سانتی‌متر باشد.'
        : 'محدودیت نصب پنجره: فاصلهٔ خالص دهانه تا فریم اصلی یا مولین مجاور باید در هر دو بُعد حداقل ۲۵۰ سانتی‌متر باشد.',
      'error'
    );
    return false;
  }
  function shapePoints(type, x, y, w, h, inset = 0) {
    const X = x + inset, Y = y + inset, W = Math.max(1, w - inset * 2), H = Math.max(1, h - inset * 2);
    const points = {
      triangle: [[.5, 0], [1, 1], [0, 1]],
      'triangle-inverted': [[0, 0], [1, 0], [.5, 1]],
      trapezoid: [[.25, 0], [.75, 0], [1, 1], [0, 1]],
      'trapezoid-inverted': [[0, 0], [1, 0], [.75, 1], [.25, 1]],
      parallelogram: [[.25, 0], [1, 0], [.75, 1], [0, 1]],
      'parallelogram-inverted': [[0, 0], [.75, 0], [1, 1], [.25, 1]],
      rhombus: [[.5, 0], [1, .5], [.5, 1], [0, .5]]
    };
    if (points[type]) return points[type].map(([a, b]) => ({ x: X + a * W, y: Y + b * H }));
    const n = ({ pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8 })[type] || 6;
    return Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + i * Math.PI * 2 / n;
      return { x: X + W / 2 + Math.cos(a) * W * .48, y: Y + H / 2 + Math.sin(a) * H * .48 };
    });
  }
  function getShapeOutlinePoints(type, x, y, w, h, inset = 0) {
    if (type === 'circle' || type === 'ellipse') {
      const points = [];
      for (let i = 0; i < 180; i++) {
        const angle = i * Math.PI * 2 / 180;
        const rx = type === 'circle' ? Math.min(w, h) / 2 : w / 2;
        const ry = type === 'circle' ? Math.min(w, h) / 2 : h / 2;
        points.push({
          x: x + w / 2 + Math.cos(angle) * rx,
          y: y + h / 2 + Math.sin(angle) * ry
        });
      }
      return inset ? getInsetPoints(points, inset) : points;
    }
    const points = shapePoints(type, x, y, w, h, 0);
    return inset ? getInsetPoints(points, inset) : points;
  }
  function clipPolygonToRect(points, left, top, right, bottom) {
    const edges = [
      { inside: p => p.x >= left, intersect: (a, b) => ({ x: left, y: a.y + (b.y - a.y) * (left - a.x) / (b.x - a.x) }) },
      { inside: p => p.x <= right, intersect: (a, b) => ({ x: right, y: a.y + (b.y - a.y) * (right - a.x) / (b.x - a.x) }) },
      { inside: p => p.y >= top, intersect: (a, b) => ({ x: a.x + (b.x - a.x) * (top - a.y) / (b.y - a.y), y: top }) },
      { inside: p => p.y <= bottom, intersect: (a, b) => ({ x: a.x + (b.x - a.x) * (bottom - a.y) / (b.y - a.y), y: bottom }) }
    ];
    let result = points;
    for (const edge of edges) {
      const input = result;
      result = [];
      if (!input.length) break;
      let previous = input[input.length - 1];
      for (const current of input) {
        if (edge.inside(current)) {
          if (!edge.inside(previous)) result.push(edge.intersect(previous, current));
          result.push(current);
        } else if (edge.inside(previous)) result.push(edge.intersect(previous, current));
        previous = current;
      }
    }
    return result;
  }
  function canvasPolygonPath(points) {
    if (!points || points.length < 3) return false;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    return true;
  }

  function getInsetPoints(points, inset) {
    if (!inset) return points.map(p => ({ ...p }));
    const n = points.length;
    if (n < 3) return points.map(p => ({ ...p }));
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = points[i];
      const b = points[(i + 1) % n];
      area += a.x * b.y - b.x * a.y;
    }
    const orientation = area >= 0 ? 1 : -1;
    const edges = [];
    for (let i = 0; i < n; i++) {
      const a = points[i];
      const b = points[(i + 1) % n];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy) || 1;
      const nx = orientation * -dy / length;
      const ny = orientation * dx / length;
      edges.push({
        x: a.x + nx * inset,
        y: a.y + ny * inset,
        dx,
        dy
      });
    }
    const result = [];
    for (let i = 0; i < n; i++) {
      const prev = edges[(i + n - 1) % n];
      const curr = edges[i];
      const cross = prev.dx * curr.dy - prev.dy * curr.dx;
      if (Math.abs(cross) < 0.000001) {
        result.push({
          x: curr.x,
          y: curr.y
        });
        continue;
      }
      const qx = curr.x - prev.x;
      const qy = curr.y - prev.y;
      const factor = (qx * curr.dy - qy * curr.dx) / cross;
      result.push({
        x: prev.x + factor * prev.dx,
        y: prev.y + factor * prev.dy
      });
    }
    return result;
  }
  function getInsetPointsSelective(points, inset, rect, edges) {
    if (!points || points.length < 3) return [];
    const n = points.length;
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = points[i], b = points[(i + 1) % n];
      area += a.x * b.y - b.x * a.y;
    }
    const orientation = area >= 0 ? 1 : -1;
    const lines = [];
    const tolerance = 0.75;
    for (let i = 0; i < n; i++) {
      const a = points[i], b = points[(i + 1) % n];
      const dx = b.x - a.x, dy = b.y - a.y;
      const length = Math.hypot(dx, dy) || 1;
      let amount = inset;
      const onLeft = Math.abs(a.x - rect.left) < tolerance && Math.abs(b.x - rect.left) < tolerance;
      const onRight = Math.abs(a.x - rect.right) < tolerance && Math.abs(b.x - rect.right) < tolerance;
      const onTop = Math.abs(a.y - rect.top) < tolerance && Math.abs(b.y - rect.top) < tolerance;
      const onBottom = Math.abs(a.y - rect.bottom) < tolerance && Math.abs(b.y - rect.bottom) < tolerance;
      if ((onLeft && !edges.left) || (onRight && !edges.right) ||
        (onTop && !edges.top) || (onBottom && !edges.bottom)) amount = 0;
      const nx = orientation * -dy / length;
      const ny = orientation * dx / length;
      lines.push({ x: a.x + nx * amount, y: a.y + ny * amount, dx, dy });
    }
    const result = [];
    for (let i = 0; i < n; i++) {
      const prev = lines[(i + n - 1) % n], curr = lines[i];
      const cross = prev.dx * curr.dy - prev.dy * curr.dx;
      if (Math.abs(cross) < 0.000001) {
        result.push({ x: curr.x, y: curr.y });
        continue;
      }
      const qx = curr.x - prev.x, qy = curr.y - prev.y;
      const factor = (qx * curr.dy - qy * curr.dx) / cross;
      result.push({ x: prev.x + factor * prev.dx, y: prev.y + factor * prev.dy });
    }
    return result;
  }
  function strokePaneEdges(points, rect, edges) {
    if (!points || points.length < 2) return;
    const tolerance = 0.75;
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      const onLeft = Math.abs(a.x - rect.left) < tolerance && Math.abs(b.x - rect.left) < tolerance;
      const onRight = Math.abs(a.x - rect.right) < tolerance && Math.abs(b.x - rect.right) < tolerance;
      const onTop = Math.abs(a.y - rect.top) < tolerance && Math.abs(b.y - rect.top) < tolerance;
      const onBottom = Math.abs(a.y - rect.bottom) < tolerance && Math.abs(b.y - rect.bottom) < tolerance;
      if ((onLeft && !edges.left) || (onRight && !edges.right) ||
        (onTop && !edges.top) || (onBottom && !edges.bottom)) continue;
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
  }
  function traceShape(type, x, y, w, h, inset = 0) {
    ctx.beginPath();
    if (type === 'circle') {
      ctx.arc(
        x + w / 2,
        y + h / 2,
        Math.max(1, Math.min(w, h) / 2 - inset),
        0,
        Math.PI * 2
      );
      return;
    }
    if (type === 'ellipse') {
      if (!inset) {
        ctx.ellipse(
          x + w / 2,
          y + h / 2,
          w / 2,
          h / 2,
          0,
          0,
          Math.PI * 2
        );
        return;
      }
      const points = [];
      const count = 180;
      for (let i = 0; i < count; i++) {
        const angle = i * Math.PI * 2 / count;
        points.push({
          x: x + w / 2 + w / 2 * Math.cos(angle),
          y: y + h / 2 + h / 2 * Math.sin(angle)
        });
      }
      const inner = getInsetPoints(points, inset);
      ctx.moveTo(inner[0].x, inner[0].y);
      inner.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      return;
    }
    const points = shapePoints(type, x, y, w, h, 0);
    const inner = getInsetPoints(points, inset);
    if (!inner.length) return;
    ctx.moveTo(inner[0].x, inner[0].y);
    inner.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
    ctx.closePath();
  }
  function ensureShapeDialog() {
    if (!$('polygonDialog')) document.body.insertAdjacentHTML('beforeend', `
      <dialog id="polygonDialog" class="tool-dialog">
        <form id="polygonForm">
          <div class="dialog-header">
            <h2>ساخت شکل هندسی</h2>
            <button type="button" class="close-dialog" data-close>×</button>
          </div>
          <div class="wd-form-grid">
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonItemNumber">شماره آیتم</label>
              <input id="polygonItemNumber" class="wd-input-box" placeholder="مثال: 101">
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonItemName">نام آیتم</label>
              <input id="polygonItemName" class="wd-input-box" placeholder="مثال: پنجره دو لنگه">
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonInstallationCode">کد نصب</label>
              <input id="polygonInstallationCode" class="wd-input-box" placeholder="مثال: INS-101">
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonSystem">سیستم</label>
              <select id="polygonSystem" class="wd-select-box">
                <option value="UPVC">UPVC</option>
                <option value="Al">AL</option>
              </select>
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonProfileId">پروفیل</label>
              <select id="polygonProfileId" class="wd-select-box">
                <option value="4" data-system="UPVC" data-width="60">وینتک سری 640 / لولایی</option>
                <option value="112" data-system="UPVC" data-width="60">بوتیا لولایی 2500</option>
              </select>
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonProfileColor">رنگ</label>
              <select id="polygonProfileColor" class="wd-select-box">
                <option value="1" data-system="UPVC" data-hex="#ffffff">سفید</option>
                <option value="2" data-system="UPVC" data-hex="#fffcd6">داخل رنگ</option>
                <option value="4" data-system="UPVC" data-hex="#b3ff00">بیرون رنگ</option>
                <option value="5" data-system="UPVC" data-hex="#9c590d">داخل لمینت</option>
                <option value="6" data-system="UPVC" data-hex="#ffbb00">بیرون لمینت</option>
                <option value="7" data-system="UPVC" data-hex="#fbdbff">تمام رنگ</option>
                <option value="8" data-system="Al" data-hex="#ffffff">پودری</option>
                <option value="9" data-system="UPVC" data-hex="#b0a100">دو طرف لمینت</option>
              </select>
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonAccessoryId">یراق</label>
              <select id="polygonAccessoryId" class="wd-select-box">
                <option value="11" data-system="UPVC">آکادو Accado</option>
                <option value="112" data-system="UPVC">GU</option>
                <option value="114" data-system="Al">یراق آلومینیوم</option>
                <option value="120" data-system="UPVC">اندو Endow</option>
                <option value="121" data-system="UPVC">ویناک Winac</option>
              </select>
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonGlassId">شیشه</label>
              <select id="polygonGlassId" class="wd-select-box">
                <option value="1" data-color="#8acde8">شیشه 4+12+4 ساده ساده</option>
                <option value="9" data-color="#c9c9c9">شیشه 4+12+4 ساده سیلور</option>
                <option value="10" data-color="#f1f1f1">شیشه 4+12+4 آیینه مشجر</option>
                <option value="11" data-color="#fdffeb">شیشه 4+12+4 مشجر مشجر</option>
                <option value="13" data-color="#fffdcc">شیشه 4+12+4 ساده طلایی</option>
                <option value="14" data-color="#777777">شیشه 4+12+4 رفلکس دودی</option>
                <option value="15" data-color="#c98f72">شیشه 4+12+4 ساده برنز لایت</option>
                <option value="16" data-color="#e5ffff">شیشه 6+8+6 ساده ساده</option>
                <option value="17" data-color="#c2f7ff">شیشه 4+10+6 ساده ساده</option>
                <option value="18" data-color="#feffad">شیشه 6+10+4 ساده طلایی</option>
                <option value="19" data-color="#ededed">شیشه 6+10+4 ساده سیلور</option>
                <option value="20" data-color="#ffefc2">شیشه 6+10+4 ساده رفلکس برنز</option>
                <option value="21" data-color="#f2f2f2">شیشه 6+10+4 ساده دودی لایت</option>
                <option value="22" data-color="#e0e0e0">شیشه 6+10+4 ساده رفلکس دودی</option>
                <option value="23" data-color="#fff4d6">شیشه 6+10+4 ساده برنز لایت</option>
                <option value="24" data-color="#f4ebf1">شیشه 6+10+4 سکوریت ساده</option>
                <option value="25" data-color="#f9dbff">شیشه 6+8+6 سکوریت سکوریت</option>
                <option value="26" data-color="#fafafa">شیشه 4+12+4 آیینه آیینه</option>
                <option value="27" data-color="#dbfffb">شیشه 4+12+4 سندبلاست ساده</option>
                <option value="28" data-color="#fcfff0">شیشه 4+10+4 ساده ساده</option>
                <option value="29" data-color="#fef5ff">شیشه 4-8-4 ساده ساده</option>
                <option value="30" data-color="#f5f5f5">شیشه 4+12+4 ساده دودی</option>
                <option value="31" data-color="#f4e0ff">شیشه 4+12+4 آینه ساتینا</option>
                <option value="32" data-color="#e3eef2">شیشه 4+12+4 ساتینا ساتینا</option>
                <option value="33" data-color="#e5e8ff">شیشه 4+12+4 ساده ساتینا</option>
                <option value="34" data-color="#cbfbe2">شیشه 4+10+6 ساده ساده سوپرکلیر</option>
                <option value="35" data-color="#e0ffee">شیشه 4+12+4 ساده مشجر</option>
              </select>
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonShapeType">نوع شکل</label>
              <select id="polygonShapeType" class="wd-select-box">
                <option value="triangle">مثلث</option>
                <option value="triangle-inverted">مثلث برعکس</option>
                <option value="circle">دایره</option>
                <option value="ellipse">بیضی</option>
                <option value="trapezoid">ذوزنقه</option>
                <option value="trapezoid-inverted">ذوزنقه برعکس</option>
                <option value="parallelogram">متوازی‌الاضلاع</option>
                <option value="parallelogram-inverted">متوازی‌الاضلاع برعکس</option>
                <option value="rhombus">لوزی</option>
                <option value="pentagon">پنج‌ضلعی</option>
                <option value="hexagon">شش‌ضلعی</option>
                <option value="heptagon">هفت‌ضلعی</option>
                <option value="octagon">هشت‌ضلعی</option>
              </select>
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonShapeWidth">عرض</label>
              <input id="polygonShapeWidth" class="wd-input-box" type="number" min="200" max="6000" value="200" required>
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonShapeHeight">ارتفاع</label>
              <input id="polygonShapeHeight" class="wd-input-box" type="number" min="200" max="6000" value="200" required>
            </div>
            <div class="wd-form-line">
              <label class="wd-form-label" for="polygonShapeCount">تعداد</label>
              <input id="polygonShapeCount" class="wd-input-box" type="number" min="1" max="20" value="1" required>
            </div>
          </div>
          <div class="dialog-actions">
            <button type="button" id="cancelPolygon">انصراف</button>
            <button type="submit" class="primary">ساخت شکل</button>
          </div>
        </form>
      </dialog>`);
    let btn = $('polygonBtn');
    if (!btn && $('newBtn')) {
      $('newBtn').insertAdjacentHTML('afterend', ' <button type="button" id="polygonBtn" class="primary">＋ غیرمستطیل</button>');
      btn = $('polygonBtn');
    }
    const dialog = $('polygonDialog');
    const form = $('polygonForm');
    const $p = id => document.getElementById('polygon' + id);
    if (!btn || btn.dataset.shapeReady) return;
    btn.dataset.shapeReady = '1';
    btn.addEventListener('click', () => {
      const mainFields = {
        ItemNumber: 'itemNumber',
        ItemName: 'itemName',
        InstallationCode: 'installationCode',
        System: 'system',
        ProfileId: 'profile_id',
        ProfileColor: 'profile_color',
        AccessoryId: 'accessory_id',
        GlassId: 'glass_id'
      };
      Object.entries(mainFields).forEach(([target, source]) => {
        const from = $(source);
        const to = $p(target);
        if (from && to) to.value = from.value;
      });
      $p('ShapeWidth').value = state.width;
      $p('ShapeHeight').value = state.height;
      $p('ShapeCount').value = state.count;
      $p('ShapeType').value = state.shape === 'rectangle' ? 'triangle' : state.shape;
      updatePolygonOptions();
      dialog.showModal();
    });
    function updatePolygonOptions() {
      const system = $p('System').value;
      ['ProfileId', 'ProfileColor', 'AccessoryId'].forEach(name => {
        const select = $p(name);
        [...select.options].forEach(option => {
          option.hidden = !!option.dataset.system && option.dataset.system !== system;
        });
        if (select.selectedOptions[0]?.hidden) {
          const option = [...select.options].find(option => !option.hidden);
          if (option) select.value = option.value;
        }
      });
    }
    $p('System').addEventListener('change', updatePolygonOptions);
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    $('cancelPolygon').addEventListener('click', () => dialog.close());
    form.addEventListener('submit', e => {
      e.preventDefault();
      const w = Number($p('ShapeWidth').value);
      const h = Number($p('ShapeHeight').value);
      const c = Number($p('ShapeCount').value);
      if (![w, h, c].every(Number.isFinite) || w < 200 || h < 200 || w > 6000 || h > 6000 || c < 1 || c > 20) {
        showMessage('عرض و ارتفاع باید بین ۲۰۰ تا ۶۰۰۰ و تعداد بین ۱ تا ۲۰ باشد.', 'error');
        return;
      }
      const mainFields = {
        ItemNumber: 'itemNumber',
        ItemName: 'itemName',
        InstallationCode: 'installationCode',
        System: 'system',
        ProfileId: 'profile_id',
        ProfileColor: 'profile_color',
        AccessoryId: 'accessory_id',
        GlassId: 'glass_id'
      };
      Object.entries(mainFields).forEach(([source, target]) => {
        const from = $p(source);
        const to = $(target);
        if (from && to) to.value = from.value;
      });
      saveHistory();
      state.width = w;
      state.height = h;
      state.count = Math.floor(c);
      state.shape = $p('ShapeType').value;
      state.mullions = [];
      state.horizontalMullions = [];
      state.openings = [];
      state.selected = null;
      state.selectedPart = null;
      state.zoom = 1;
      state.tool = 'select';
      state.drag = null;
      syncInputs();
      renderSettings();
      draw();
      dialog.close();
    });
  }
  function drawSideFrame() {
    const g = geom();
    const s = g.side;
    if (!s) return;
    const { x, y, fw, fh, t } = s;
    const border = Math.max(1, state.glassBorder * s.scale);
    const inner = {
      x: x + t,
      y: y + t,
      w: Math.max(0, fw - 2 * t),
      h: Math.max(0, fh - 2 * t)
    };
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, fw, fh);
    ctx.strokeRect(x, y, fw, fh);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + t, y + t);
    ctx.moveTo(x + fw, y);
    ctx.lineTo(x + fw - t, y + t);
    ctx.moveTo(x, y + fh);
    ctx.lineTo(x + t, y + fh - t);
    ctx.moveTo(x + fw, y + fh);
    ctx.lineTo(x + fw - t, y + fh - t);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
    ctx.strokeRect(inner.x, inner.y, inner.w, inner.h);
    const vertical = [...(s.mullions || [])].sort((a, b) => a.pos - b.pos);
    const horizontal = [...(s.horizontalMullions || [])].sort((a, b) => a.pos - b.pos);
    const mw = Math.max(3, state.mullionWidth * s.scale);
    const xs = [0, ...vertical.map(m => m.pos), 1];
    const ys = [0, ...horizontal.map(m => m.pos), 1];
    for (let r = 0; r < ys.length - 1; r++) {
      for (let c = 0; c < xs.length - 1; c++) {
        const left = inner.x + xs[c] * inner.w + (c ? mw / 2 : 0);
        const right = inner.x + xs[c + 1] * inner.w - (c < vertical.length ? mw / 2 : 0);
        const top = inner.y + ys[r] * inner.h + (r ? mw / 2 : 0);
        const bottom = inner.y + ys[r + 1] * inner.h - (r < horizontal.length ? mw / 2 : 0);
        if (right <= left || bottom <= top) continue;
        ctx.fillStyle = '#fff';
        ctx.fillRect(left, top, right - left, bottom - top);
        ctx.strokeRect(left, top, right - left, bottom - top);
        const gx = left + border;
        const gy = top + border;
        const gw = Math.max(0, right - left - border * 2);
        const gh = Math.max(0, bottom - top - border * 2);
        ctx.fillStyle = state.glassColor || '#8bd9f7';
        ctx.fillRect(gx, gy, gw, gh);
        ctx.strokeRect(gx, gy, gw, gh);
        // چهار نیم‌ساز گوشه‌های نوار شیشه
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.lineTo(gx, gy);
        ctx.moveTo(right, top);
        ctx.lineTo(gx + gw, gy);
        ctx.moveTo(right, bottom);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.moveTo(left, bottom);
        ctx.lineTo(gx, gy + gh);
        ctx.stroke();
      }
    }
    vertical.forEach(m => {
      const mx = inner.x + m.pos * inner.w;
      ctx.fillStyle = '#fff';
      ctx.fillRect(mx - mw / 2, inner.y, mw, inner.h);
      ctx.strokeRect(mx - mw / 2, inner.y, mw, inner.h);
    });
    horizontal.forEach(m => {
      const my = inner.y + m.pos * inner.h;
      ctx.fillStyle = '#fff';
      ctx.fillRect(inner.x, my - mw / 2, inner.w, mw);
      ctx.strokeRect(inner.x, my - mw / 2, inner.w, mw);
    });
    ctx.restore();
  }
  // با تغییر تم، Canvas دوباره رسم می‌شود تا رنگ اندازه‌ها فوراً عوض شود.
  document.addEventListener('designer-theme-change', () => draw());

  function draw() {
    if (!canvas.clientWidth) return;
    const g = geom();
    const { w, h, x, y, fw, fh, t } = g;
    dimensionLabels.length = 0;
    const inner = {
      x: x + t,
      y: y + t,
      w: Math.max(0, fw - 2 * t),
      h: Math.max(0, fh - 2 * t)
    };
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.lineJoin = 'miter';
    drawWindow(g, inner);
    if (g.side?.connector) {
      const c = g.side.connector;
      // فقط یک پروفیل رابط تک‌خطی بین دو فریم
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = state.selectedPart === 'connection' ? '#1672f9' : '#111';
      ctx.lineWidth = state.selectedPart === 'connection' ? 2.5 : 1;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    }
    drawSideFrame();
    if (state.previewMullion && !state.drag) {
      const p = state.previewMullion;
      const gp = glassAt(p);
      if (gp && (state.tool === 'mullion' || state.tool === 'horizontalMullion') &&
        Number(state.toolCount || 1) === 1) {
        const cell = getCellAt(gp);
        const vertical = state.tool === 'mullion';
        // پیش‌نمایش باید دقیقاً از مختصات واقعی پروفیل‌ها استفاده کند تا
        // لبهٔ آبی بدون فاصله به فریم یا مولین مجاور برسد.
        const pos = vertical ? (p.x - x) / Math.max(1, fw) : (p.y - y) / Math.max(1, fh);
        const mw = Math.max(3, state.mullionWidth * g.scale);
        const leftM = cell.leftId == null ? null : state.mullions.find(m => m.id === cell.leftId);
        const rightM = cell.rightId == null ? null : state.mullions.find(m => m.id === cell.rightId);
        const topM = cell.topId == null ? null : state.horizontalMullions.find(m => m.id === cell.topId);
        const bottomM = cell.bottomId == null ? null : state.horizontalMullions.find(m => m.id === cell.bottomId);
        const leftEdge = leftM ? x + leftM.pos * fw + mw / 2 : inner.x;
        const rightEdge = rightM ? x + rightM.pos * fw - mw / 2 : inner.x + inner.w;
        const topEdge = topM ? y + topM.pos * fh + mw / 2 : inner.y;
        const bottomEdge = bottomM ? y + bottomM.pos * fh - mw / 2 : inner.y + inner.h;
        ctx.save();
        ctx.strokeStyle = '#1672f9';
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        if (vertical) {
          const mx = x + pos * fw;
          const y1 = topEdge;
          const y2 = bottomEdge;
          ctx.fillRect(mx - mw / 2, y1, mw, y2 - y1);
          ctx.strokeRect(mx - mw / 2 + 1, y1 + 1, Math.max(0, mw - 2), Math.max(0, y2 - y1 - 2));
          const my = (y1 + y2) / 2;
          ctx.beginPath();
          ctx.moveTo(x, my);
          ctx.lineTo(x + fw, my);
          ctx.stroke();
          ctx.fillStyle = '#1672f9';
          ctx.font = `${state.dimensionFontWeight} ${Math.max(g.w <= 600 ? 9 : 16, state.dimensionFontSize * g.scale * getMobileDimensionScale(g.w <= 600))}px ${state.dimensionFontFamily}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          // اندازه‌ها فقط از عرض کل گرفته می‌شوند و هیچ‌وقت منفی نمایش داده نمی‌شوند.
          const leftWidth = Math.max(0, roundDimensionToFive((mx - leftEdge) / Math.max(1, fw) * Number(state.width || 0)));
          const rightWidth = Math.max(0, roundDimensionToFive((rightEdge - mx) / Math.max(1, fw) * Number(state.width || 0)));
          const leftEdgeX = leftEdge;
          const rightEdgeX = rightEdge;
          ctx.fillText(String(leftWidth), (leftEdgeX + mx) / 2, my - 8);
          ctx.fillText(String(rightWidth), (mx + rightEdgeX) / 2, my - 8);
        } else {
          const my = y + pos * fh;
          const x1 = leftEdge;
          const x2 = rightEdge;
          ctx.fillRect(x1, my - mw / 2, x2 - x1, mw);
          ctx.strokeRect(x1 + 1, my - mw / 2 + 1, Math.max(0, x2 - x1 - 2), Math.max(0, mw - 2));
          const mx = (x1 + x2) / 2;
          ctx.beginPath();
          ctx.moveTo(mx, y);
          ctx.lineTo(mx, y + fh);
          ctx.stroke();
          ctx.fillStyle = '#1672f9';
          ctx.font = `${state.dimensionFontWeight} ${Math.max(g.w <= 600 ? 9 : 16, state.dimensionFontSize * g.scale * getMobileDimensionScale(g.w <= 600))}px ${state.dimensionFontFamily}`;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'left';
          // اندازه‌ها فقط از ارتفاع کل گرفته می‌شوند و هیچ‌وقت منفی نمایش داده نمی‌شوند.
          const topHeight = Math.max(0, roundDimensionToFive((my - topEdge) / Math.max(1, fh) * Number(state.height || 0)));
          const bottomHeight = Math.max(0, roundDimensionToFive((bottomEdge - my) / Math.max(1, fh) * Number(state.height || 0)));
          const topEdgeY = topEdge;
          const bottomEdgeY = bottomEdge;
          ctx.fillText(String(topHeight), mx + 12, (topEdgeY + my) / 2);
          ctx.fillText(String(bottomHeight), mx + 12, (my + bottomEdgeY) / 2);
        }
        ctx.restore();
      } else if (gp && (state.tool === 'mullion' || state.tool === 'horizontalMullion') &&
        Number(state.toolCount || 1) > 1) {
        // پیش‌نمایش مولین‌های ۲ و ۳: در همان خانه پخش می‌شوند و عمداً عدد ندارند.
        const cell = getCellAt(gp);
        const vertical = state.tool === 'mullion';
        const mw = Math.max(3, state.mullionWidth * g.scale);
        const leftM = cell.leftId == null ? null : state.mullions.find(m => m.id === cell.leftId);
        const rightM = cell.rightId == null ? null : state.mullions.find(m => m.id === cell.rightId);
        const topM = cell.topId == null ? null : state.horizontalMullions.find(m => m.id === cell.topId);
        const bottomM = cell.bottomId == null ? null : state.horizontalMullions.find(m => m.id === cell.bottomId);
        const leftPos = leftM ? Number(leftM.pos) : 0;
        const rightPos = rightM ? Number(rightM.pos) : 1;
        const topPos = topM ? Number(topM.pos) : 0;
        const bottomPos = bottomM ? Number(bottomM.pos) : 1;
        // لبه‌های طولی مثل رسم مولین واقعی باقی می‌مانند؛ اما مرکز مولین‌های
        // پیش‌نمایش باید از مختصات خام مراکز فریم/مولین مجاور محاسبه شود.
        const leftEdge = leftM ? x + leftPos * fw + mw / 2 : inner.x;
        const rightEdge = rightM ? x + rightPos * fw - mw / 2 : inner.x + inner.w;
        const topEdge = topM ? y + topPos * fh + mw / 2 : inner.y;
        const bottomEdge = bottomM ? y + bottomPos * fh - mw / 2 : inner.y + inner.h;
        const count = Math.min(3, Math.max(2, Number(state.toolCount || 2)));
        ctx.save();
        ctx.strokeStyle = '#1672f9';
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        for (let i = 1; i <= count; i++) {
          const fraction = i / (count + 1);
          if (vertical) {
            // دقیقاً همان فرمول محل قرارگیری مولین واقعی در pointerdown
            const mx = x + (leftPos + (rightPos - leftPos) * fraction) * fw;
            ctx.fillRect(mx - mw / 2, topEdge, mw, bottomEdge - topEdge);
            ctx.strokeRect(mx - mw / 2 + 1, topEdge + 1, Math.max(0, mw - 2), Math.max(0, bottomEdge - topEdge - 2));
          } else {
            // دقیقاً همان فرمول محل قرارگیری مولین واقعی در pointerdown
            const my = y + (topPos + (bottomPos - topPos) * fraction) * fh;
            ctx.fillRect(leftEdge, my - mw / 2, rightEdge - leftEdge, mw);
            ctx.strokeRect(leftEdge + 1, my - mw / 2 + 1, Math.max(0, rightEdge - leftEdge - 2), Math.max(0, mw - 2));
          }
        }
        ctx.restore();
      } else if (gp && (state.tool === 'fullVerticalMullion' || state.tool === 'fullHorizontalMullion')) {
        // مولین سراسری: پیش‌نمایش با اندازه‌های دو طرف مولین، از فریم تا فریم.
        const vertical = state.tool === 'fullVerticalMullion';
        const pos = vertical ? gp.x : gp.y;
        const mw = Math.max(3, state.mullionWidth * g.scale);
        ctx.save();
        ctx.strokeStyle = '#1672f9';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.font = `${state.dimensionFontWeight} ${Math.max(g.w <= 600 ? 9 : 16, state.dimensionFontSize * g.scale * getMobileDimensionScale(g.w <= 600))}px ${state.dimensionFontFamily}`;
        // پس‌زمینهٔ مولین سراسری مثل پیش‌نمایش بقیه مولین‌ها شیشه‌ای و آبیِ نیمه‌شفاف است.
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.textBaseline = 'middle';
        if (vertical) {
          const mx = inner.x + pos * inner.w;
          const y1 = inner.y;
          const y2 = inner.y + inner.h;
          ctx.fillRect(mx - mw / 2, y1, mw, inner.h);
          ctx.strokeRect(mx - mw / 2, y1, mw, inner.h);
          const guideY = (y1 + y2) / 2;
          ctx.beginPath();
          ctx.moveTo(x, guideY);
          ctx.lineTo(x + fw, guideY);
          ctx.stroke();
          ctx.fillStyle = '#1672f9';
          ctx.textAlign = 'center';
          ctx.fillText(String(Math.max(0, Math.round(pos * state.width + 1e-7))), (inner.x + mx) / 2, guideY - 10);
          ctx.fillText(String(Math.max(0, Math.round((1 - pos) * state.width + 1e-7))), (mx + inner.x + inner.w) / 2, guideY - 10);
        } else {
          const my = inner.y + pos * inner.h;
          const x1 = inner.x;
          const x2 = inner.x + inner.w;
          ctx.fillRect(x1, my - mw / 2, inner.w, mw);
          ctx.strokeRect(x1, my - mw / 2, inner.w, mw);
          const guideX = (x1 + x2) / 2;
          ctx.beginPath();
          ctx.moveTo(guideX, y);
          ctx.lineTo(guideX, y + fh);
          ctx.stroke();
          ctx.fillStyle = '#1672f9';
          ctx.textAlign = 'left';
          ctx.fillText(String(Math.max(0, Math.round(pos * state.height + 1e-7))), guideX + 12, (inner.y + my) / 2);
          ctx.fillText(String(Math.max(0, Math.round((1 - pos) * state.height + 1e-7))), guideX + 12, (my + inner.y + inner.h) / 2);
        }
        ctx.restore();
      }
    }
    if (state.drag) {
      const d = state.drag;
      ctx.save();
      if ((state.shape || 'rectangle') !== 'rectangle') {
        traceShape(state.shape, x, y, fw, fh, t);
        ctx.clip();
      }
      ctx.strokeStyle = '#1672f9';
      ctx.fillStyle = 'rgba(22,114,249,.18)';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      const fontSize = Math.max(g.w <= 600 ? 9 : 16, state.dimensionFontSize * g.scale * getMobileDimensionScale(g.w <= 600));
      ctx.font = `${state.dimensionFontWeight} ${fontSize}px ${state.dimensionFontFamily}`;
      ctx.fillStyle = '#1672f9';
      ctx.textBaseline = 'middle';
      if (d.type === 'mullion' && Number.isFinite(d.previewPos)) {
        const movingMullion = state.mullions[d.index];
        const topJoin = movingMullion?.topId == null ? null : state.horizontalMullions.find(m => m.id === movingMullion.topId);
        const bottomJoin = movingMullion?.bottomId == null ? null : state.horizontalMullions.find(m => m.id === movingMullion.bottomId);
        // انتهای پیش‌نمایش دقیقاً روی لبهٔ فریم/مولین مجاور قرار می‌گیرد.
        const mx = x + d.previewPos * fw;
        const y1 = topJoin ? y + topJoin.pos * fh + Math.max(3, state.mullionWidth * g.scale) / 2 : inner.y;
        const y2 = bottomJoin ? y + bottomJoin.pos * fh - Math.max(3, state.mullionWidth * g.scale) / 2 : inner.y + inner.h;
        const mw = Math.max(3, state.mullionWidth * g.scale);
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.fillRect(mx - mw / 2, y1, mw, y2 - y1);
        ctx.strokeRect(mx - mw / 2 + 1, y1 + 1, Math.max(0, mw - 2), Math.max(0, y2 - y1 - 2));
        const otherVertical = state.mullions
          .filter((m, i) => i !== d.index)
          .sort((a, b) => a.pos - b.pos);
        const previousVertical = [...otherVertical].reverse().find(m => m.pos < d.previewPos);
        const nextVertical = otherVertical.find(m => m.pos > d.previewPos);
        const leftMeasureEdge = previousVertical
          ? x + previousVertical.pos * fw + mw / 2 : inner.x;
        const rightMeasureEdge = nextVertical
          ? x + nextVertical.pos * fw - mw / 2 : inner.x + inner.w;
        const guideY = (y1 + y2) / 2;
        ctx.beginPath();
        ctx.moveTo(x, guideY);
        ctx.lineTo(x + fw, guideY);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0066ff';
        ctx.fillText(
          String(roundDimensionToFive(d.previewPos * state.width)),
          (leftMeasureEdge + mx) / 2,
          guideY - 10
        );
        ctx.fillText(
          String(roundDimensionToFive((1 - d.previewPos) * state.width)),
          (mx + rightMeasureEdge) / 2,
          guideY - 10
        );
      } else if (d.type === 'horizontalMullion' && Number.isFinite(d.previewPos)) {
        const movingMullion = state.horizontalMullions[d.index];
        const leftJoin = movingMullion?.leftId == null ? null : state.mullions.find(m => m.id === movingMullion.leftId);
        const rightJoin = movingMullion?.rightId == null ? null : state.mullions.find(m => m.id === movingMullion.rightId);
        // انتهای پیش‌نمایش افقی دقیقاً روی لبهٔ فریم/مولین مجاور قرار می‌گیرد.
        const my = y + d.previewPos * fh;
        const x1 = leftJoin ? x + leftJoin.pos * fw + Math.max(3, state.mullionWidth * g.scale) / 2 : inner.x;
        const x2 = rightJoin ? x + rightJoin.pos * fw - Math.max(3, state.mullionWidth * g.scale) / 2 : inner.x + inner.w;
        const mh = Math.max(3, state.mullionWidth * g.scale);
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.fillRect(x1, my - mh / 2, x2 - x1, mh);
        ctx.strokeRect(x1 + 1, my - mh / 2 + 1, Math.max(0, x2 - x1 - 2), Math.max(0, mh - 2));
        const otherHorizontal = state.horizontalMullions
          .filter((m, i) => i !== d.index)
          .sort((a, b) => a.pos - b.pos);
        const previousHorizontal = [...otherHorizontal].reverse().find(m => m.pos < d.previewPos);
        const nextHorizontal = otherHorizontal.find(m => m.pos > d.previewPos);
        const topMeasureEdge = previousHorizontal
          ? y + previousHorizontal.pos * fh + mh / 2 : inner.y;
        const bottomMeasureEdge = nextHorizontal
          ? y + nextHorizontal.pos * fh - mh / 2 : inner.y + inner.h;
        const guideX = (x1 + x2) / 2;
        ctx.beginPath();
        ctx.moveTo(guideX, y);
        ctx.lineTo(guideX, y + fh);
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0066ff';
        ctx.font = `${state.dimensionFontWeight} ${fontSize}px ${state.dimensionFontFamily}`;
        ctx.globalAlpha = 1;
        ctx.fillText(
          String(roundDimensionToFive(d.previewPos * state.height)),
          guideX + 12,
          (topMeasureEdge + my) / 2
        );
        ctx.fillText(
          String(roundDimensionToFive((1 - d.previewPos) * state.height)),
          guideX + 12,
          (my + bottomMeasureEdge) / 2
        );
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.restore();
    drawDimensions(g);

    // خطوط راهنمای بازشو و یراق‌آلات هم باید داخل مرز هندسی فریم بمانند.
    // این مرز مستقل از فریم اصلی است؛ فقط محتوای داخل شکل را محدود می‌کند.
    ctx.save();
    if ((state.shape || 'rectangle') !== 'rectangle') {
      traceShape(state.shape, x, y, fw, fh, t);
      ctx.clip();
    }
    drawFrontOpeningGuides(g, inner);
    const hardwareScale = g.scale || 1;
    state.openings.forEach((o, i) => {
      const b = getOpeningBounds(o, inner);
      let ox = b.x;
      let oy = b.y;
      let ow = b.w;
      let oh = b.h;
      const ft = Math.max(
        1,
        state.sashFrame * (o.isDoor ? 1.45 : 1) * hardwareScale
      );
      const overlap = Math.min(3, ft * 0.15);
      if (!b.leftM) {
        ox -= overlap;
        ow += overlap;
      }
      if (!b.rightM) ow += overlap;
      if (!b.topM) {
        oy -= overlap;
        oh += overlap;
      }
      if (!b.bottomM) oh += overlap;
      const glassBorder = Math.max(
        1,
        state.glassBorder * hardwareScale
      );
      const glassY = oy + ft;
      const glassH = Math.max(0, oh - ft * 2);
      const gy = glassY + glassBorder;
      const gh = Math.max(0, glassH - glassBorder * 2);
      if ((state.shape || 'rectangle') !== 'rectangle') {
        drawShapedOpeningHardware(
          o, ox, oy, ow, oh, ft, hardwareScale,
          x, y, fw, fh, t
        );
      } else {
        drawOpeningHardware(
          ox, oy, ow, oh, ft, hardwareScale,
          o.direction, gy, gh, o.fixed,
          o.openingType || 'single',
          !!o.isDoor
        );
      }
    });
    ctx.restore();
    // $('status').textContent =
    //   `عرض: ${fa(state.width)} | ارتفاع: ${fa(state.height)} | تعداد: ${fa(state.count)} | مولین عمودی: ${fa(state.mullions.length)} | مولین افقی: ${fa(state.horizontalMullions.length)}`;
  }
  // رسم بدنه مولین به‌صورت مستطیلی و با گوشه‌های قائم.
  // نوار سفید فارسی‌بُر کنار شیشه، جداگانه در drawWindow رسم می‌شود.
  function drawMullionStrip(x, y, w, h, selected, scale = 1) {
  if (!(w > 0 && h > 0)) return;
  ctx.beginPath();
  ctx.rect(x, y, w, h);

  // بدنه مولین کاملاً سفید و مات می‌ماند؛ دو سرِ اتصال با فارسی‌بُر ۴۵ درجه بریده می‌شوند.
  ctx.fillStyle = '#fff';
  ctx.fill();
  if (selected) {
    ctx.fillStyle = 'rgba(22,114,249,.18)';
    ctx.fill();
  }
  ctx.strokeStyle = selected ? '#1672f9' : '#111';
  ctx.lineWidth = selected ? 1.5 : Math.max(1, scale);
  ctx.setLineDash([]);
  ctx.stroke();
}

  function drawMullions(g, inner, mullions = state.mullions, horizontalMullions = state.horizontalMullions, nested = false) {
    const scale = g.scale || 1;
    const mw = Math.max(3, state.mullionWidth * scale);
    // مرکز مولین اصلی با محل تقسیم‌بندی خط اندازه یکی می‌شود؛
    // ضخامت نوار و مختصات مولین‌های تو در تو بدون تغییر می‌ماند.
    const mullionCenterX = m => nested
      ? inner.x + m.pos * inner.w
      : g.x + m.pos * g.fw;
    const mullionCenterY = m => nested
      ? inner.y + m.pos * inner.h
      : g.y + m.pos * g.fh;
    if (nested && (mullions.length || horizontalMullions.length)) {
      const glassBorder = Math.max(1, state.glassBorder * scale);
      const vertical = [...mullions].sort((a, b) => a.pos - b.pos);
      const horizontal = [...horizontalMullions].sort((a, b) => a.pos - b.pos);
      const boundsX = [0, ...vertical.map(m => m.pos), 1];
      const boundsY = [0, ...horizontal.map(m => m.pos), 1];
      for (let r = 0; r < boundsY.length - 1; r++) {
        for (let c = 0; c < boundsX.length - 1; c++) {
          const rowTop = boundsY[r];
          const rowBottom = boundsY[r + 1];
          const colLeft = boundsX[c];
          const colRight = boundsX[c + 1];
          const rowMiddle = (rowTop + rowBottom) / 2;
          const colMiddle = (colLeft + colRight) / 2;
          const leftMullion = c > 0 ? vertical[c - 1] : null;
          const rightMullion = c < vertical.length ? vertical[c] : null;
          const topMullion = r > 0 ? horizontal[r - 1] : null;
          const bottomMullion = r < horizontal.length ? horizontal[r] : null;
          const leftTop = leftMullion ? horizontal.find(v => v.id === leftMullion.topId) : null;
          const leftBottom = leftMullion ? horizontal.find(v => v.id === leftMullion.bottomId) : null;
          const rightTop = rightMullion ? horizontal.find(v => v.id === rightMullion.topId) : null;
          const rightBottom = rightMullion ? horizontal.find(v => v.id === rightMullion.bottomId) : null;
          const topLeft = topMullion ? vertical.find(v => v.id === topMullion.leftId) : null;
          const topRight = topMullion ? vertical.find(v => v.id === topMullion.rightId) : null;
          const bottomLeft = bottomMullion ? vertical.find(v => v.id === bottomMullion.leftId) : null;
          const bottomRight = bottomMullion ? vertical.find(v => v.id === bottomMullion.rightId) : null;
          const leftFirst = leftTop ? leftTop.pos : (leftMullion?.y1 ?? 0);
          const leftLast = leftBottom ? leftBottom.pos : (leftMullion?.y2 ?? 1);
          const rightFirst = rightTop ? rightTop.pos : (rightMullion?.y1 ?? 0);
          const rightLast = rightBottom ? rightBottom.pos : (rightMullion?.y2 ?? 1);
          const topFirst = topLeft ? topLeft.pos : (topMullion?.x1 ?? 0);
          const topLast = topRight ? topRight.pos : (topMullion?.x2 ?? 1);
          const bottomFirst = bottomLeft ? bottomLeft.pos : (bottomMullion?.x1 ?? 0);
          const bottomLast = bottomRight ? bottomRight.pos : (bottomMullion?.x2 ?? 1);
          const edges = {
            left: !!leftMullion && rowMiddle >= Math.min(leftFirst, leftLast) - 0.0001 && rowMiddle <= Math.max(leftFirst, leftLast) + 0.0001,
            right: !!rightMullion && rowMiddle >= Math.min(rightFirst, rightLast) - 0.0001 && rowMiddle <= Math.max(rightFirst, rightLast) + 0.0001,
            top: !!topMullion && colMiddle >= Math.min(topFirst, topLast) - 0.0001 && colMiddle <= Math.max(topFirst, topLast) + 0.0001,
            bottom: !!bottomMullion && colMiddle >= Math.min(bottomFirst, bottomLast) - 0.0001 && colMiddle <= Math.max(bottomFirst, bottomLast) + 0.0001
          };
          const left = inner.x + colLeft * inner.w + (c > 0 && edges.left ? mw / 2 : 0);
          const right = inner.x + colRight * inner.w - (c < vertical.length && edges.right ? mw / 2 : 0);
          const top = inner.y + rowTop * inner.h + (r > 0 && edges.top ? mw / 2 : 0);
          const bottom = inner.y + rowBottom * inner.h - (r < horizontal.length && edges.bottom ? mw / 2 : 0);
          if (right <= left || bottom <= top) continue;
          ctx.fillStyle = '#fff';
          ctx.fillRect(left, top, right - left, bottom - top);
          ctx.strokeStyle = '#111';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          if (edges.left) { ctx.moveTo(left, top); ctx.lineTo(left, bottom); }
          if (edges.right) { ctx.moveTo(right, top); ctx.lineTo(right, bottom); }
          if (edges.top) { ctx.moveTo(left, top); ctx.lineTo(right, top); }
          if (edges.bottom) { ctx.moveTo(left, bottom); ctx.lineTo(right, bottom); }
          ctx.stroke();
          ctx.beginPath();
          if (edges.left && edges.top) { ctx.moveTo(left, top); ctx.lineTo(left + glassBorder, top + glassBorder); }
          if (edges.right && edges.top) { ctx.moveTo(right, top); ctx.lineTo(right - glassBorder, top + glassBorder); }
          if (edges.left && edges.bottom) { ctx.moveTo(left, bottom); ctx.lineTo(left + glassBorder, bottom - glassBorder); }
          if (edges.right && edges.bottom) { ctx.moveTo(right, bottom); ctx.lineTo(right - glassBorder, bottom - glassBorder); }
          ctx.stroke();
          const gx = left + (edges.left ? glassBorder : 0);
          const gy = top + (edges.top ? glassBorder : 0);
          const gw = right - left - (edges.left ? glassBorder : 0) - (edges.right ? glassBorder : 0);
          const gh = bottom - top - (edges.top ? glassBorder : 0) - (edges.bottom ? glassBorder : 0);
          if (gw <= 0 || gh <= 0) continue;
          ctx.fillStyle = state.glassColor || '#8bd9f7';
          // فقط سطح رنگی شیشه کمی زیر مرز خانه‌های مجاور ادامه پیدا می‌کند
          // تا درز سفید ناشی از گرد شدن پیکسل‌ها دیده نشود.
          // خطوط قاب/نوار شیشه و ابعاد مولین‌ها دست‌نخورده باقی می‌مانند.
          const seamOverlap = Math.max(0.8, 0.8 * scale);
          const overlapLeft = c > 0 ? seamOverlap : 0;
          const overlapRight = c < vertical.length ? seamOverlap : 0;
          const overlapTop = r > 0 ? seamOverlap : 0;
          const overlapBottom = r < horizontal.length ? seamOverlap : 0;
          ctx.fillRect(
            gx - overlapLeft,
            gy - overlapTop,
            gw + overlapLeft + overlapRight,
            gh + overlapTop + overlapBottom
          );
          ctx.strokeStyle = (state.selectedPart === 'glass' && state.selected?.type !== 'opening') ? '#1672f9' : '#111';
          ctx.lineWidth = (state.selectedPart === 'glass' && state.selected?.type !== 'opening') ? 2 : 0.7;
          ctx.beginPath();
          if (edges.left) { ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); }
          if (edges.right) { ctx.moveTo(gx + gw, gy); ctx.lineTo(gx + gw, gy + gh); }
          if (edges.top) { ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); }
          if (edges.bottom) { ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); }
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      }
    }
    mullions.forEach((m, i) => {
      const mx = mullionCenterX(m);
      let first = 0;
      let last = 1;
      if (nested) {
        const topM = horizontalMullions.find(v => v.id === m.topId);
        const bottomM = horizontalMullions.find(v => v.id === m.bottomId);
        first = topM
          ? topM.pos + mw / 2 / Math.max(1, inner.h)
          : (m.y1 ?? 0);
        last = bottomM
          ? bottomM.pos - mw / 2 / Math.max(1, inner.h)
          : (m.y2 ?? 1);
      } else {
        const range = getMullionRange(m, 'vertical');
        first = range.first;
        last = range.last;
      }
      const topJoin = !nested ? horizontalMullions.find(v => v.id === m.topId) : null;
      const bottomJoin = !nested ? horizontalMullions.find(v => v.id === m.bottomId) : null;
      const y1 = topJoin
        ? g.y + topJoin.pos * g.fh + mw / 2
        : inner.y + first * inner.h;
      const y2 = bottomJoin
        ? g.y + bottomJoin.pos * g.fh - mw / 2
        : inner.y + last * inner.h;
      if (y2 <= y1) return;
      const bx = mx - mw / 2;
      const selected = nested
        ? state.selected?.nestedId === m.id
        : state.selected?.type === 'mullion' && state.selected.index === i;
      drawMullionStrip(bx, y1, mw, y2 - y1, selected, scale);
      if (nested && state.drag?.type === 'nestedMullion' && state.drag.nestedId === m.id && Number.isFinite(state.drag.previewPos)) {
        const previewX = nested ? inner.x + state.drag.previewPos * inner.w : g.x + state.drag.previewPos * g.fw;
        drawMullionStrip(previewX - mw / 2, y1, mw, Math.max(0, y2 - y1), true, scale);
      }
    });
    horizontalMullions.forEach((m, i) => {
      const my = mullionCenterY(m);
      let first = 0;
      let last = 1;
      if (nested) {
        const leftM = mullions.find(v => v.id === m.leftId);
        const rightM = mullions.find(v => v.id === m.rightId);
        first = leftM
          ? leftM.pos + mw / 2 / Math.max(1, inner.w)
          : (m.x1 ?? 0);
        last = rightM
          ? rightM.pos - mw / 2 / Math.max(1, inner.w)
          : (m.x2 ?? 1);
      } else {
        const range = getMullionRange(m, 'horizontal');
        first = range.first;
        last = range.last;
      }
      const leftJoin = !nested ? mullions.find(v => v.id === m.leftId) : null;
      const rightJoin = !nested ? mullions.find(v => v.id === m.rightId) : null;
      const x1 = leftJoin
        ? g.x + leftJoin.pos * g.fw + mw / 2
        : inner.x + first * inner.w;
      const x2 = rightJoin
        ? g.x + rightJoin.pos * g.fw - mw / 2
        : inner.x + last * inner.w;
      if (x2 <= x1) return;
      const by = my - mw / 2;
      const selected = nested
        ? state.selected?.nestedId === m.id
        : state.selected?.type === 'horizontalMullion' && state.selected.index === i;
      drawMullionStrip(x1, by, x2 - x1, mw, selected, scale);
      if (nested && state.drag?.type === 'nestedHorizontalMullion' && state.drag.nestedId === m.id && Number.isFinite(state.drag.previewPos)) {
        const previewY = nested ? inner.y + state.drag.previewPos * inner.h : g.y + state.drag.previewPos * g.fh;
        drawMullionStrip(x1, previewY - mw / 2, Math.max(0, x2 - x1), mw, true, scale);
      }
    });
    ctx.setLineDash([]);
  }
  // مستطیل‌ها از ابتدای پنل (بالا برای پنل افقی، چپ برای پنل عمودی)
  // با اندازه کامل چیده می‌شوند؛ فقط در انتهای مسیر یک مستطیل باقیمانده
  // با هر نسبتی که لازم باشد رسم می‌شود.
  const panelSizeOptions = [100, 120, 150];
  function getPanelSegments(length, scale = 1, panelSize = 166.666) {
    if (!(length > 0)) return { segments: [], offset: 0, fullCount: 0, remainder: 0 };
    const unit = Math.max(1, Number(panelSize) || 166.666) * Math.max(0.0001, scale);
    const fullCount = Math.floor((length + 1e-7) / unit);
    const remainder = Math.max(0, length - fullCount * unit);
    const segments = Array.from({ length: fullCount }, () => unit);
    // باقیمانده فقط در انتهای پنل می‌آید؛ حتی اگر 10%، 25%، 70% یا 84% باشد.
    if (remainder > Math.max(0.5, unit * 0.005)) segments.push(remainder);
    return { segments, offset: 0, fullCount, remainder };
  }

  function drawPanels(g, inner) {
    const scale = g.scale || 1;
    const glassBorder = Math.max(1, state.glassBorder * scale);
    const mullionWidth = Math.max(3, state.mullionWidth * scale);
    const type = state.shape || 'rectangle';
    const isRectangle = type === 'rectangle';
    state.panels.forEach((panel, index) => {
      // هنگام جابه‌جایی، پنل اصلی در محل قبلی ثابت می‌ماند؛
      // پس از رها کردن، همان پنل به گرید مقصد منتقل می‌شود.
      const leftMullion = state.mullions.find(m => m.id === panel.leftId);
      const rightMullion = state.mullions.find(m => m.id === panel.rightId);
      const topMullion = state.horizontalMullions.find(m => m.id === panel.topId);
      const bottomMullion = state.horizontalMullions.find(m => m.id === panel.bottomId);
      const left = (leftMullion ? g.x + leftMullion.pos * g.fw : inner.x)
        + (leftMullion ? mullionWidth / 2 : 0);
      const right = (rightMullion ? g.x + rightMullion.pos * g.fw : inner.x + inner.w)
        - (rightMullion ? mullionWidth / 2 : 0);
      const top = (topMullion ? g.y + topMullion.pos * g.fh : inner.y)
        + (topMullion ? mullionWidth / 2 : 0);
      const bottom = (bottomMullion ? g.y + bottomMullion.pos * g.fh : inner.y + inner.h)
        - (bottomMullion ? mullionWidth / 2 : 0);
      if (right <= left || bottom <= top) return;
      const selected = state.selected?.type === 'panel' &&
        state.selected.index === index && state.panelHighlight;
      ctx.save();
      if (isRectangle) {
        const x = left + glassBorder;
        const y = top + glassBorder;
        const w = right - left - glassBorder * 2;
        const h = bottom - top - glassBorder * 2;
        if (w <= 0 || h <= 0) { ctx.restore(); return; }
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.fillStyle = '#fff';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = selected ? '#1672f9' : '#222';
        ctx.lineWidth = selected ? Math.max(2, 2 * scale) : Math.max(1, scale);
        const vertical = panel.orientation === 'vertical';
        const axisLength = vertical ? w : h;
        const layout = getPanelSegments(axisLength, scale, panel.panelSize);
        let cursor = layout.offset;
        layout.segments.forEach(segmentLength => {
          ctx.strokeRect(
            vertical ? x + cursor : x,
            vertical ? y : y + cursor,
            vertical ? segmentLength : w,
            vertical ? h : segmentLength
          );
          cursor += segmentLength;
        });
        ctx.restore();
        if (selected) {
          ctx.save();
          ctx.fillStyle = 'rgba(22,114,249,.18)';
          ctx.strokeStyle = '#1672f9';
          ctx.lineWidth = Math.max(2, 2 * scale);
          ctx.fillRect(x, y, w, h);
          ctx.strokeRect(x, y, w, h);
          ctx.restore();
        }
        return;
      }

      // پنل چندضلعی از تقاطع شکل واقعی شیشه با محدوده سلول ساخته می‌شود.
      const shapeInside = getShapeOutlinePoints(type, g.x, g.y, g.fw, g.fh, g.t);
      const cellPolygon = clipPolygonToRect(shapeInside, left, top, right, bottom);
      if (cellPolygon.length < 3) { ctx.restore(); return; }
      const panelPolygon = getInsetPoints(cellPolygon, glassBorder);
      if (panelPolygon.length < 3) { ctx.restore(); return; }

      ctx.beginPath();
      panelPolygon.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.save();
      ctx.clip();

      const bounds = {
        x: Math.min(...panelPolygon.map(p => p.x)),
        y: Math.min(...panelPolygon.map(p => p.y)),
        w: Math.max(...panelPolygon.map(p => p.x)) - Math.min(...panelPolygon.map(p => p.x)),
        h: Math.max(...panelPolygon.map(p => p.y)) - Math.min(...panelPolygon.map(p => p.y))
      };
      ctx.strokeStyle = selected ? '#1672f9' : '#222';
      ctx.lineWidth = selected ? Math.max(2, 2 * scale) : Math.max(1, scale);
      const vertical = panel.orientation === 'vertical';
      const axisLength = vertical ? bounds.w : bounds.h;
      const layout = getPanelSegments(axisLength, scale, panel.panelSize);
      let cursor = layout.offset;
      layout.segments.forEach(segmentLength => {
        if (vertical) {
          ctx.strokeRect(bounds.x + cursor, bounds.y, segmentLength, bounds.h);
        } else {
          ctx.strokeRect(bounds.x, bounds.y + cursor, bounds.w, segmentLength);
        }
        cursor += segmentLength;
      });
      ctx.restore();

      // مرز بیرونی پنل دقیقاً روی اضلاع شکل هندسی قرار می‌گیرد.
      ctx.beginPath();
      panelPolygon.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.strokeStyle = selected ? '#1672f9' : '#222';
      ctx.lineWidth = selected ? Math.max(2, 2 * scale) : Math.max(1, scale);
      ctx.stroke();
      if (selected) {
        ctx.beginPath();
        panelPolygon.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.fill();
        ctx.strokeStyle = '#1672f9';
        ctx.lineWidth = Math.max(2, 2 * scale);
        ctx.stroke();
      }
      ctx.restore();
    });
  }
  // پیش‌نمایش پنل از همان محدوده و اندازه‌بندی پنل واقعی استفاده می‌کند.
  // ظاهر آبی این تابع مستقل است تا کد رسم پنلِ قرارگرفته تغییر نکند.
  function drawPanelBluePreviewAt(p, g, inner, orientation, panelSize = 120) {
    if (!p) return;
    const gp = glassAt(p);
    if (!gp) return;
    const cell = getCellAt(gp);
    if (!cell) return;
    const scale = g.scale || 1;
    const glassBorder = Math.max(1, state.glassBorder * scale);
    const mullionWidth = Math.max(3, state.mullionWidth * scale);
    const leftM = cell.leftId == null ? null : state.mullions.find(m => m.id === cell.leftId);
    const rightM = cell.rightId == null ? null : state.mullions.find(m => m.id === cell.rightId);
    const topM = cell.topId == null ? null : state.horizontalMullions.find(m => m.id === cell.topId);
    const bottomM = cell.bottomId == null ? null : state.horizontalMullions.find(m => m.id === cell.bottomId);
    const left = (leftM ? g.x + leftM.pos * g.fw : inner.x) + (leftM ? mullionWidth / 2 : 0);
    const right = (rightM ? g.x + rightM.pos * g.fw : inner.x + inner.w) - (rightM ? mullionWidth / 2 : 0);
    const top = (topM ? g.y + topM.pos * g.fh : inner.y) + (topM ? mullionWidth / 2 : 0);
    const bottom = (bottomM ? g.y + bottomM.pos * g.fh : inner.y + inner.h) - (bottomM ? mullionWidth / 2 : 0);
    const x = left + glassBorder;
    const y = top + glassBorder;
    const w = right - left - glassBorder * 2;
    const h = bottom - top - glassBorder * 2;
    if (w <= 0 || h <= 0) return;
    ctx.save();
    if ((state.shape || 'rectangle') !== 'rectangle') {
      traceShape(state.shape, g.x, g.y, g.fw, g.fh, g.t);
      ctx.clip();
    }
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#1672f9';
    ctx.lineWidth = Math.max(2, 2 * scale);
    ctx.setLineDash([]);
    const vertical = orientation === 'vertical';
    const layout = getPanelSegments(vertical ? w : h, scale, panelSize);
    let cursor = layout.offset;
    layout.segments.forEach(segmentLength => {
      ctx.strokeRect(
        vertical ? x + cursor : x,
        vertical ? y : y + cursor,
        vertical ? segmentLength : w,
        vertical ? h : segmentLength
      );
      cursor += segmentLength;
    });
    // همان پس‌زمینه آبی کم‌رنگ و مرز آبی پنل
    ctx.fillStyle = 'rgba(22,114,249,.18)';
    ctx.strokeStyle = '#1672f9';
    ctx.lineWidth = Math.max(2, 2 * scale);
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  function drawWindow(g, inner) {
    const { x, y, fw, fh, t } = g;
    const type = state.shape || 'rectangle';
    const scale = g.scale || 1;
    const glassBorder = Math.max(1, state.glassBorder * scale);
    const mullionWidth = Math.max(3, state.mullionWidth * scale);
    const isRectangle = type === 'rectangle';
    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    if (isRectangle) {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1;
      ctx.fillRect(x, y, fw, fh);
      ctx.strokeRect(x, y, fw, fh);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + t, y + t);
      ctx.moveTo(x + fw, y);
      ctx.lineTo(x + fw - t, y + t);
      ctx.moveTo(x, y + fh);
      ctx.lineTo(x + t, y + fh - t);
      ctx.moveTo(x + fw, y + fh);
      ctx.lineTo(x + fw - t, y + fh - t);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#111';
      ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
      ctx.strokeRect(inner.x, inner.y, inner.w, inner.h);
      ctx.beginPath();
      ctx.moveTo(inner.x, inner.y);
      ctx.lineTo(inner.x + glassBorder, inner.y + glassBorder);
      ctx.moveTo(inner.x + inner.w, inner.y);
      ctx.lineTo(inner.x + inner.w - glassBorder, inner.y + glassBorder);
      ctx.moveTo(inner.x, inner.y + inner.h);
      ctx.lineTo(inner.x + glassBorder, inner.y + inner.h - glassBorder);
      ctx.moveTo(inner.x + inner.w, inner.y + inner.h);
      ctx.lineTo(inner.x + inner.w - glassBorder, inner.y + inner.h - glassBorder);
      ctx.stroke();
      // شیشهٔ گرید مستطیلی یک سطح پیوسته است؛
      // مرزبندی مولین‌ها نباید شیشه را به قطعات جدا تقسیم کند.
      // نوار سفید پیرامونی حفظ می‌شود؛ مولین‌ها بعداً روی شیشه رسم می‌شوند.
      const glassX = inner.x + glassBorder;
      const glassY = inner.y + glassBorder;
      const glassW = Math.max(0, inner.w - glassBorder * 2);
      const glassH = Math.max(0, inner.h - glassBorder * 2);

      ctx.fillStyle = state.glassColor || '#8bd9f7';
      ctx.fillRect(glassX, glassY, glassW, glassH);
      ctx.strokeStyle =
        (state.selectedPart === 'glass' && state.selected?.type !== 'opening')
          ? '#1672f9'
          : '#111';
      ctx.lineWidth =
        (state.selectedPart === 'glass' && state.selected?.type !== 'opening')
          ? 2
          : 0.7;
      ctx.strokeRect(glassX, glassY, glassW, glassH);
      if (state.selectedPart === 'glass' && state.selected?.type !== 'opening') {
        ctx.save();
        const gx = inner.x + glassBorder;
        const gy = inner.y + glassBorder;
        const gw = Math.max(0, inner.w - glassBorder * 2);
        const gh = Math.max(0, inner.h - glassBorder * 2);
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.strokeStyle = '#1672f9';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([]);
        ctx.fillRect(gx, gy, gw, gh);
        ctx.strokeRect(gx, gy, gw, gh);
        ctx.restore();
      }
      if (state.selectedPart === 'frame') {
        ctx.save();
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.strokeStyle = '#1672f9';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.rect(x, y, fw, fh);
        ctx.rect(inner.x, inner.y, inner.w, inner.h);
        ctx.fill('evenodd');
        ctx.strokeRect(x, y, fw, fh);
        ctx.strokeRect(inner.x, inner.y, inner.w, inner.h);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + t, y + t);
        ctx.moveTo(x + fw, y);
        ctx.lineTo(x + fw - t, y + t);
        ctx.moveTo(x, y + fh);
        ctx.lineTo(x + t, y + fh - t);
        ctx.moveTo(x + fw, y + fh);
        ctx.lineTo(x + fw - t, y + fh - t);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      traceShape(type, x, y, fw, fh);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = state.selectedPart === 'frame' ? '#1672f9' : '#111';
      ctx.lineWidth = state.selectedPart === 'frame' ? 2 : 1;
      ctx.stroke();
      traceShape(type, x, y, fw, fh, t);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawCustomGlass(g, inner, glassBorder, mullionWidth);
      if (type !== 'circle' && type !== 'ellipse') {
        const outer = shapePoints(type, x, y, fw, fh, 0);
        const frameInner = getInsetPoints(outer, t);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 1;
        ctx.beginPath();
        outer.forEach((p, i) => {
          const q = frameInner[i];
          if (!q) return;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
        });
        ctx.stroke();
        const glassOuter = getInsetPoints(outer, t);
        const glassInner = getInsetPoints(outer, t + glassBorder);
        ctx.beginPath();
        glassOuter.forEach((p, i) => {
          const q = glassInner[i];
          if (!q) return;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
        });
        ctx.stroke();
      }
    }
    // فقط مولین و پنل داخل مرز شکل هندسی محدود می‌شوند؛
    // فریم لنگه باید بعد از شیشه و بدون کلیپ، در لایه جلو رسم شود.
    if (!isRectangle) {
      ctx.save();
      traceShape(type, x, y, fw, fh, t);
      ctx.clip();
    }
    // نوار سفیدِ کنار مولین‌ها (زهوار/حاشیه شیشه)؛
    // این نوار جدا از بدنه مولین رسم می‌شود و سرِ چهارگوشه آن فارسی‌بُر ۴۵ درجه است.
    if (isRectangle) {
      const bevel = glassBorder;
      const drawBeveledStrip = points => {
        if (!points || points.length !== 4) return;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
        ctx.closePath();
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = Math.max(0.7, 0.7 * scale);
        ctx.stroke();
      };
      // نوارهای کنار مولین عمودی در محل برخورد با مولین افقی قطعه می‌شوند؛
      // هر قطعه با سرِ فارسی‌بُر ۴۵ درجه رسم می‌شود تا چهار گوشهٔ اتصال تمیز باشد.
      state.mullions.forEach(m => {
        const range = getMullionRange(m, 'vertical');
        const mx = g.x + m.pos * g.fw;
        const topJoin = state.horizontalMullions.find(v => v.id === m.topId);
        const bottomJoin = state.horizontalMullions.find(v => v.id === m.bottomId);
        const y1 = topJoin
          ? g.y + topJoin.pos * g.fh + mullionWidth / 2
          : inner.y + range.first * inner.h;
        const y2 = bottomJoin
          ? g.y + bottomJoin.pos * g.fh - mullionWidth / 2
          : inner.y + range.last * inner.h;
        if (y2 <= y1) return;
        const leftEdge = mx - mullionWidth / 2;
        const rightEdge = mx + mullionWidth / 2;
        const cuts = [y1, y2];
        state.horizontalMullions.forEach(hm => {
          const hr = getMullionRange(hm, 'horizontal');
          if (m.pos < hr.first - 1e-6 || m.pos > hr.last + 1e-6) return;
          const cy = g.y + hm.pos * g.fh;
          const half = mullionWidth / 2;
          const a = Math.max(y1, cy - half), b = Math.min(y2, cy + half);
          if (b > a) cuts.push(a, b);
        });
        cuts.sort((a, b) => a - b);
        const intervals = [];
        for (let i = 0; i < cuts.length - 1; i++) {
          const a = cuts[i], b = cuts[i + 1];
          if (b - a < 0.5) continue;
          const mid = (a + b) / 2;
          const covered = state.horizontalMullions.some(hm => {
            const hr = getMullionRange(hm, 'horizontal');
            const cy = g.y + hm.pos * g.fh;
            return m.pos >= hr.first - 1e-6 && m.pos <= hr.last + 1e-6 && Math.abs(mid - cy) < mullionWidth / 2;
          });
          if (!covered) intervals.push([a, b]);
        }
        intervals.forEach(([a, b]) => {
          const bevelEnd = Math.min(bevel, (b - a) / 2);
          if (bevelEnd <= 0) return;
          drawBeveledStrip([
            { x: leftEdge - bevel, y: a + bevelEnd }, { x: leftEdge, y: a },
            { x: leftEdge, y: b }, { x: leftEdge - bevel, y: b - bevelEnd }
          ]);
          drawBeveledStrip([
            { x: rightEdge, y: a }, { x: rightEdge + bevel, y: a + bevelEnd },
            { x: rightEdge + bevel, y: b - bevelEnd }, { x: rightEdge, y: b }
          ]);
        });
      });
      // نوارهای کنار مولین افقی نیز در محل عبور مولین‌های عمودی فارسی‌بُر می‌شوند.
      state.horizontalMullions.forEach(m => {
        const range = getMullionRange(m, 'horizontal');
        const my = g.y + m.pos * g.fh;
        const leftJoin = state.mullions.find(v => v.id === m.leftId);
        const rightJoin = state.mullions.find(v => v.id === m.rightId);
        const x1 = leftJoin
          ? g.x + leftJoin.pos * g.fw + mullionWidth / 2
          : inner.x + range.first * inner.w;
        const x2 = rightJoin
          ? g.x + rightJoin.pos * g.fw - mullionWidth / 2
          : inner.x + range.last * inner.w;
        if (x2 <= x1) return;
        const topEdge = my - mullionWidth / 2;
        const bottomEdge = my + mullionWidth / 2;
        const cuts = [x1, x2];
        state.mullions.forEach(vm => {
          const vr = getMullionRange(vm, 'vertical');
          if (m.pos < vr.first - 1e-6 || m.pos > vr.last + 1e-6) return;
          const cx = g.x + vm.pos * g.fw;
          const half = mullionWidth / 2;
          const a = Math.max(x1, cx - half), b = Math.min(x2, cx + half);
          if (b > a) cuts.push(a, b);
        });
        cuts.sort((a, b) => a - b);
        for (let i = 0; i < cuts.length - 1; i++) {
          const a = cuts[i], b = cuts[i + 1];
          if (b - a < 0.5) continue;
          const mid = (a + b) / 2;
          const covered = state.mullions.some(vm => {
            const vr = getMullionRange(vm, 'vertical');
            const cx = g.x + vm.pos * g.fw;
            return m.pos >= vr.first - 1e-6 && m.pos <= vr.last + 1e-6 && Math.abs(mid - cx) < mullionWidth / 2;
          });
          if (covered) continue;
          const bevelEnd = Math.min(bevel, (b - a) / 2);
          if (bevelEnd <= 0) continue;
          drawBeveledStrip([
            { x: a + bevelEnd, y: topEdge - bevel }, { x: a, y: topEdge },
            { x: b, y: topEdge }, { x: b - bevelEnd, y: topEdge - bevel }
          ]);
          drawBeveledStrip([
            { x: a, y: bottomEdge }, { x: a + bevelEnd, y: bottomEdge + bevel },
            { x: b - bevelEnd, y: bottomEdge + bevel }, { x: b, y: bottomEdge }
          ]);
        }
      });
    }
    drawMullions(g, inner);
    drawPanels(g, inner);
    if (state.drag?.type === 'panel') {
      drawPanelBluePreviewAt(state.drag.current, g, inner,
        state.panels[state.drag.index]?.orientation,
        state.panels[state.drag.index]?.panelSize || 120);
    } else if (state.previewMullion &&
      (state.tool === 'verticalPanel' || state.tool === 'horizontalPanel')) {
      drawPanelBluePreviewAt(state.previewMullion, g, inner,
        state.tool === 'verticalPanel' ? 'vertical' : 'horizontal', 120);
    }
    if (!isRectangle) ctx.restore();
    function drawShapedOpening(o, i, ox, oy, ow, oh, ft, isDragging) {
      // لبه بیرونی لنگه کمی از خط داخلی فریم اصلی عبور می‌کند تا
      // قاب بازشو روی فریم اصلی بنشیند و به آن نچسبد.
      const sashOverlap = Math.max(2.5, ft * 0.22);
      const outerShape = getShapeOutlinePoints(type, x, y, fw, fh, t - sashOverlap);
      const outer = clipPolygonToRect(outerShape, ox, oy, ox + ow, oy + oh);
      if (outer.length < 3) return;
      const sashInner = getInsetPoints(outer, ft);
      if (sashInner.length < 3) return;
      const glassPoly = getInsetPoints(sashInner, glassBorder);
      if (glassPoly.length < 3) return;
      const bounds = points => ({
        x: Math.min(...points.map(p => p.x)), y: Math.min(...points.map(p => p.y)),
        w: Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x)),
        h: Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y))
      });
      const glassBounds = bounds(glassPoly);
      ctx.save();
      // قاب سش دقیقاً از تقاطع شکل هندسی و محدوده بازشو ساخته می‌شود.
      if (canvasPolygonPath(outer)) {
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
      }
      if (canvasPolygonPath(sashInner)) {
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
      }
      // اتصال فارسی گوشه‌ها همیشه رسم می‌شود؛ حتی اگر برش شکل هندسی
      // تعداد رأس‌های چندضلعی را بیشتر یا کمتر از چهار کرده باشد.
      // همین اتصال برای نوار دور شیشه نیز رسم می‌شود تا هیچ گوشه‌ای مخفی نماند.
      function drawVisibleMiterJoints(ringOuter, ringInner) {
        if (!ringOuter || !ringInner || ringOuter.length !== ringInner.length || ringOuter.length < 3) return;
        ctx.save();
        ctx.beginPath();
        for (let corner = 0; corner < ringOuter.length; corner++) {
          ctx.moveTo(ringOuter[corner].x, ringOuter[corner].y);
          ctx.lineTo(ringInner[corner].x, ringInner[corner].y);
        }
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 1;
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
        ctx.stroke();
        ctx.restore();
      }
      drawVisibleMiterJoints(outer, sashInner);
      drawVisibleMiterJoints(sashInner, glassPoly);
      if (canvasPolygonPath(glassPoly)) {
        ctx.fillStyle = state.glassColor || '#8bd9f7';
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      if (state.selectedPart === 'glass' && state.selected?.index === i && state.selected.type === 'opening') {
        if (canvasPolygonPath(glassPoly)) {
          ctx.fillStyle = 'rgba(22,114,249,.22)'; ctx.fill();
          ctx.strokeStyle = '#1672f9'; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      if (o.lockType && o.lockType !== 'نرمال' && glassBounds.w > 0 && glassBounds.h > 0) {
        ctx.save();
        ctx.font = '500 13px IRANSansWeb, Tahoma, Arial, sans-serif';
        ctx.fillStyle = '#183247'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
        const lines = wrapCanvasText(o.lockType, Math.max(1, glassBounds.w - 12));
        const lineHeight = 18;
        const firstY = glassBounds.y + glassBounds.h / 2 - lines.length * lineHeight / 2 + lineHeight / 2;
        // نوشته نیز داخل مرز واقعی شیشه محدود می‌ماند.
        if (canvasPolygonPath(glassPoly)) ctx.clip();
        lines.forEach((line, n) => ctx.fillText(line, glassBounds.x + glassBounds.w / 2, firstY + n * lineHeight));
        ctx.restore();
      }
      if (state.selectedPart === 'openingFrame' && state.selected?.index === i && state.selected.type === 'opening') {
        ctx.save();
        if (canvasPolygonPath(outer)) { ctx.fillStyle = 'rgba(22,114,249,.18)'; ctx.fill(); }
        if (canvasPolygonPath(outer)) { ctx.strokeStyle = '#1672f9'; ctx.lineWidth = 1.5; ctx.stroke(); }
        if (canvasPolygonPath(sashInner)) { ctx.strokeStyle = '#1672f9'; ctx.lineWidth = 1.5; ctx.stroke(); }
        ctx.restore();
      }
      if (!o.fixed || o.openingType === 'french-simple') {
        ctx.save();
        if (canvasPolygonPath(glassPoly)) ctx.clip();
        drawOpeningLines(
          glassBounds.x, glassBounds.y, glassBounds.w, glassBounds.h,
          o.type || 'normal', o.direction,
          ox, oy, ow, oh, ft,
          o.openingType === 'french-simple' ? 'single' : (o.openingType || 'single'),
          !!o.isDoor
        );
        ctx.restore();
      }
      if (glassBounds.w > 0 && glassBounds.h > 0 && o.children) {
        ctx.save();
        if (canvasPolygonPath(glassPoly)) ctx.clip();
        drawNestedContents(o.children, glassBounds.x, glassBounds.y, glassBounds.w, glassBounds.h, scale, 0);
        ctx.restore();
      }
      ctx.restore();
    }

    state.openings.forEach((o, i) => {
      const isDragging = state.drag?.type === 'opening' &&
        state.drag.index === i;
      // هنگام جابه‌جایی، فریم اصلی در جای قبلی کاملاً قابل‌مشاهده می‌ماند.
      const b = getOpeningBounds(o, inner);
      let ox = b.x;
      let oy = b.y;
      let ow = b.w;
      let oh = b.h;
      const ft = Math.max(1, state.sashFrame * (o.isDoor ? 1.45 : 1) * scale);
      const overlap = Math.min(3, ft * 0.15);
      if (!b.leftM) {
        ox -= overlap;
        ow += overlap;
      }
      if (!b.rightM) ow += overlap;
      if (!b.topM) {
        oy -= overlap;
        oh += overlap;
      }
      if (!b.bottomM) oh += overlap;
      if (!isRectangle) {
        drawShapedOpening(o, i, ox, oy, ow, oh, ft, isDragging);
        return;
      }
      ctx.save();
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1;
      ctx.fillRect(ox, oy, ow, oh);
      ctx.strokeRect(ox, oy, ow, oh);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + ft, oy + ft);
      ctx.moveTo(ox + ow, oy);
      ctx.lineTo(ox + ow - ft, oy + ft);
      ctx.moveTo(ox, oy + oh);
      ctx.lineTo(ox + ft, oy + oh - ft);
      ctx.moveTo(ox + ow, oy + oh);
      ctx.lineTo(ox + ow - ft, oy + oh - ft);
      ctx.stroke();
      const glassX = ox + ft;
      const glassY = oy + ft;
      const glassW = Math.max(0, ow - ft * 2);
      const glassH = Math.max(0, oh - ft * 2);
      ctx.fillStyle = '#fff';
      ctx.fillRect(glassX, glassY, glassW, glassH);
      ctx.strokeStyle = '#111';
      ctx.strokeRect(glassX, glassY, glassW, glassH);
      ctx.beginPath();
      ctx.moveTo(glassX, glassY);
      ctx.lineTo(glassX + glassBorder, glassY + glassBorder);
      ctx.moveTo(glassX + glassW, glassY);
      ctx.lineTo(glassX + glassW - glassBorder, glassY + glassBorder);
      ctx.moveTo(glassX, glassY + glassH);
      ctx.lineTo(glassX + glassBorder, glassY + glassH - glassBorder);
      ctx.moveTo(glassX + glassW, glassY + glassH);
      ctx.lineTo(glassX + glassW - glassBorder, glassY + glassH - glassBorder);
      ctx.stroke();
      const gx = glassX + glassBorder;
      const gy = glassY + glassBorder;
      const gw = Math.max(0, glassW - glassBorder * 2);
      const gh = Math.max(0, glassH - glassBorder * 2);
      ctx.fillStyle = state.glassColor || '#8bd9f7';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = '#111';
      ctx.strokeRect(gx, gy, gw, gh);
      if (state.selectedPart === 'glass' &&
        state.selected?.index === i && state.selected.type === 'opening') {
        ctx.fillStyle = 'rgba(22,114,249,.22)';
        ctx.fillRect(gx, gy, gw, gh);
        ctx.strokeStyle = '#1672f9';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx, gy, gw, gh);
        ctx.lineWidth = 1;
      }
      // نام قفل انتخاب‌شده فقط روی شیشهٔ همان بازشو نمایش داده می‌شود.
      // قفل نرمال هیچ نوشته‌ای روی شیشه ندارد.
      if (o.lockType && o.lockType !== 'نرمال' && gw > 0 && gh > 0) {
        ctx.save();
        const lockLabel = o.lockType;
        const maxTextWidth = Math.max(1, gw - 12);
        const fontSize = 13;
        const lineHeight = 18;
        ctx.font = `500 ${fontSize}px IRANSansWeb, Tahoma, Arial, sans-serif`;
        ctx.fillStyle = '#183247';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = 'rtl';
        const lines = wrapCanvasText(lockLabel, maxTextWidth);
        const totalTextHeight = lines.length * lineHeight;
        const firstLineY = gy + gh / 2 - totalTextHeight / 2 + lineHeight / 2;
        lines.forEach((line, lineIndex) => {
          ctx.fillText(line, gx + gw / 2, firstLineY + lineIndex * lineHeight);
        });
        ctx.restore();
      }
      if (state.selectedPart === 'openingFrame' &&
        state.selected?.index === i &&
        state.selected.type === 'opening') {
        ctx.save();
        ctx.fillStyle = 'rgba(22,114,249,.18)';
        ctx.strokeStyle = '#1672f9';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.rect(ox, oy, ow, oh);
        ctx.rect(glassX, glassY, glassW, glassH);
        ctx.fill('evenodd');
        ctx.strokeRect(ox, oy, ow, oh);
        ctx.strokeRect(glassX, glassY, glassW, glassH);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + ft, oy + ft);
        ctx.moveTo(ox + ow, oy);
        ctx.lineTo(ox + ow - ft, oy + ft);
        ctx.moveTo(ox, oy + oh);
        ctx.lineTo(ox + ft, oy + oh - ft);
        ctx.moveTo(ox + ow, oy + oh);
        ctx.lineTo(ox + ow - ft, oy + oh - ft);
        ctx.stroke();
        ctx.restore();
      }
      if (!o.fixed || o.openingType === 'french-simple') {
        drawOpeningLines(
          gx, gy, gw, gh,
          o.type || 'normal',
          o.direction,
          ox, oy, ow, oh, ft,
          o.openingType === 'french-simple'
            ? 'single'
            : (o.openingType || 'single'),
          !!o.isDoor
        );
      }
      if (gw > 0 && gh > 0 && o.children) {
        drawNestedContents(o.children, gx, gy, gw, gh, scale, 0);
      }
      ctx.restore();
    });
    // پیش‌نمایش نصب و جابه‌جایی دقیقاً از یک تابع و یک هندسه استفاده می‌کنند.
    if (state.drag?.type === 'opening' && state.drag.current) {
      const movingOpening = state.openings[state.drag.index];
      drawOpeningBluePreviewAt(state.drag.current, g, inner, {
        isDoor: !!movingOpening?.isDoor,
        excludeIndex: state.drag.index
      });
    } else if (!state.drag && state.previewMullion &&
      (state.tool === 'opening' || state.tool === 'doorOpening')) {
      drawOpeningBluePreviewAt(state.previewMullion, g, inner);
    }
    ctx.restore();
  }
  function drawNestedContents(children, x, y, w, h, scale, depth = 0) {
    if (!children || depth > 8 || w <= 2 || h <= 2) return;
    const mullions = children.mullions || [];
    const horizontal = children.horizontalMullions || [];
    const panels = children.panels || [];
    const openings = children.openings || [];
    const gb = Math.max(2, state.glassBorder * scale * 0.65);
    drawMullions({ scale }, { x, y, w, h }, mullions, horizontal, true);
    panels.forEach(panel => {
      const leftM = mullions.find(m => m.id === panel.leftId);
      const rightM = mullions.find(m => m.id === panel.rightId);
      const topM = horizontal.find(m => m.id === panel.topId);
      const bottomM = horizontal.find(m => m.id === panel.bottomId);
      const left = x + (leftM ? leftM.pos : 0) * w;
      const right = x + (rightM ? rightM.pos : 1) * w;
      const top = y + (topM ? topM.pos : 0) * h;
      const bottom = y + (bottomM ? bottomM.pos : 1) * h;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1;
      ctx.fillRect(left + 2, top + 2, Math.max(0, right - left - 4), Math.max(0, bottom - top - 4));
      ctx.strokeRect(left + 2, top + 2, Math.max(0, right - left - 4), Math.max(0, bottom - top - 4));
      const panelWidth = Math.max(0, right - left - 4);
      const panelHeight = Math.max(0, bottom - top - 4);
      const vertical = panel.orientation === 'vertical';
      const layout = getPanelSegments(vertical ? panelWidth : panelHeight, scale, panel.panelSize);
      let cursor = layout.offset;
      layout.segments.forEach(segmentLength => {
        ctx.strokeRect(
          vertical ? left + 2 + cursor : left + 2,
          vertical ? top + 2 : top + 2 + cursor,
          vertical ? segmentLength : panelWidth,
          vertical ? panelHeight : segmentLength
        );
        cursor += segmentLength;
      });
    });
    openings.forEach(o => {
      const leftM = mullions.find(m => m.id === o.leftId);
      const rightM = mullions.find(m => m.id === o.rightId);
      const topM = horizontal.find(m => m.id === o.topId);
      const bottomM = horizontal.find(m => m.id === o.bottomId);
      const ox = x + (leftM ? leftM.pos : 0) * w;
      const oy = y + (topM ? topM.pos : 0) * h;
      const ow = Math.max(0, ((rightM ? rightM.pos : 1) - (leftM ? leftM.pos : 0)) * w);
      const oh = Math.max(0, ((bottomM ? bottomM.pos : 1) - (topM ? topM.pos : 0)) * h);
      if (ow < 4 || oh < 4) return;
      const ft = Math.max(2, state.sashFrame * scale * 0.55);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1;
      ctx.fillRect(ox, oy, ow, oh);
      ctx.strokeRect(ox, oy, ow, oh);
      const gx = ox + ft + gb;
      const gy = oy + ft + gb;
      const gw = Math.max(0, ow - 2 * (ft + gb));
      const gh = Math.max(0, oh - 2 * (ft + gb));
      ctx.fillStyle = state.glassColor || '#8bd9f7';
      ctx.fillRect(ox + ft, oy + ft, Math.max(0, ow - ft * 2), Math.max(0, oh - ft * 2));
      ctx.strokeRect(ox + ft, oy + ft, Math.max(0, ow - ft * 2), Math.max(0, oh - ft * 2));
      if (gw > 0 && gh > 0) drawNestedContents(o.children, gx, gy, gw, gh, scale * 0.85, depth + 1);
    });
  }
  function drawFrontOpeningGuides(g, inner) {
    const scale = g.scale || 1;
    function drawGuide(ox, oy, ow, oh, direction, ft, localScale, openingType, isDoor = false) {
      drawOpeningLines(
        ox + ft,
        oy + ft,
        Math.max(0, ow - ft * 2),
        Math.max(0, oh - ft * 2),
        'normal',
        direction,
        ox, oy, ow, oh, ft,
        openingType || 'single',
        isDoor
      );
    }
    function drawNestedGuides(children, x, y, w, h, localScale, depth) {
      if (!children || depth > 8 || w <= 2 || h <= 2) return;
      const vertical = children.mullions || [];
      const horizontal = children.horizontalMullions || [];
      for (const o of (children.openings || [])) {
        const leftM = vertical.find(m => m.id === o.leftId);
        const rightM = vertical.find(m => m.id === o.rightId);
        const topM = horizontal.find(m => m.id === o.topId);
        const bottomM = horizontal.find(m => m.id === o.bottomId);
        const leftRatio = leftM ? leftM.pos : 0;
        const rightRatio = rightM ? rightM.pos : 1;
        const topRatio = topM ? topM.pos : 0;
        const bottomRatio = bottomM ? bottomM.pos : 1;
        const ox = x + leftRatio * w;
        const oy = y + topRatio * h;
        const ow = Math.max(0, (rightRatio - leftRatio) * w);
        const oh = Math.max(0, (bottomRatio - topRatio) * h);
        if (ow <= 4 || oh <= 4) continue;
        const ft = Math.max(2, state.sashFrame * localScale * 0.55);
        const gb = Math.max(2, state.glassBorder * localScale * 0.65);
        if (!o.fixed) drawGuide(ox, oy, ow, oh, o.direction, ft, localScale, o.openingType || 'single');
        const gx = ox + ft + gb;
        const gy = oy + ft + gb;
        const gw = Math.max(0, ow - 2 * (ft + gb));
        const gh = Math.max(0, oh - 2 * (ft + gb));
        drawNestedGuides(o.children, gx, gy, gw, gh, localScale * 0.85, depth + 1);
      }
    }
    // ابتدا خطوط بازشوهای اصلی؛ سپس خطوط بازشوهای تو‌در‌تو، همگی در لایهٔ جلو.
    for (let i = 0; i < state.openings.length; i++) {
      const o = state.openings[i];
      const b = getOpeningBounds(o, inner);
      const ft = Math.max(1, state.sashFrame * (o.isDoor ? 1.45 : 1) * scale);
      const overlap = Math.min(3, ft * 0.15);
      let ox = b.x, oy = b.y, ow = b.w, oh = b.h;
      if (!b.leftM) { ox -= overlap; ow += overlap; }
      if (!b.rightM) ow += overlap;
      if (!b.topM) { oy -= overlap; oh += overlap; }
      if (!b.bottomM) oh += overlap;
      if (!o.fixed) drawGuide(ox, oy, ow, oh, o.direction, ft, scale, o.openingType || 'single', !!o.isDoor);
      const gx = ox + ft + Math.max(1, state.glassBorder * scale);
      const gy = oy + ft + Math.max(1, state.glassBorder * scale);
      const gw = Math.max(0, ow - 2 * (ft + Math.max(1, state.glassBorder * scale)));
      const gh = Math.max(0, oh - 2 * (ft + Math.max(1, state.glassBorder * scale)));
      drawNestedGuides(o.children, gx, gy, gw, gh, scale * 0.85, 1);
    }
  }
  // پیش‌نمایش آبی پنجره و در، با همان ابعاد و گوشه‌های فارسی‌بُرِ فریم واقعی
  function drawOpeningBluePreviewAt(p, g, inner, options = {}) {
    if (!p) return;
    const gp = glassAt(p);
    if (!gp) return;
    const cell = getCellAt(gp);
    if (!cell) return;
    const excludeIndex = Number.isInteger(options.excludeIndex) ? options.excludeIndex : -1;
    const occupied = state.openings.some((o, index) => index !== excludeIndex && sameCell(o, cell));
    const isDoor = typeof options.isDoor === 'boolean'
      ? options.isDoor
      : state.tool === 'doorOpening';
    const clearance = getOpeningCellClearance(cell);
    const minimum = isDoor ? 300 : 250;
    if (occupied || clearance.width < minimum || clearance.height < minimum) return;

    const o = { ...cell };
    const b = getOpeningBounds(o, inner);
    const scale = g.scale || 1;
    const ft = Math.max(1, state.sashFrame * (isDoor ? 1.45 : 1) * scale);
    const overlap = Math.min(3, ft * 0.15);
    let ox = b.x, oy = b.y, ow = b.w, oh = b.h;
    if (!b.leftM) { ox -= overlap; ow += overlap; }
    if (!b.rightM) ow += overlap;
    if (!b.topM) { oy -= overlap; oh += overlap; }
    if (!b.bottomM) oh += overlap;
    if (ow <= 0 || oh <= 0) return;

    ctx.save();
    ctx.strokeStyle = '#1672f9';
    ctx.fillStyle = 'rgba(22,114,249,.18)';
    ctx.lineWidth = Math.max(2, 2 * scale);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.setLineDash([]);

    if ((state.shape || 'rectangle') !== 'rectangle') {
      const sashOverlap = Math.max(2.5, ft * 0.22);
      const outerShape = getShapeOutlinePoints(state.shape, g.x, g.y, g.fw, g.fh, g.t - sashOverlap);
      const outer = clipPolygonToRect(outerShape, ox, oy, ox + ow, oy + oh);
      const sashInner = getInsetPoints(outer, ft);
      const glassPoly = getInsetPoints(sashInner, Math.max(1, state.glassBorder * scale));
      if (outer.length < 3 || sashInner.length < 3 || glassPoly.length < 3) {
        ctx.restore();
        return;
      }
      const trace = points => {
        ctx.beginPath();
        points.forEach((point, i) => i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
        ctx.closePath();
      };
      trace(glassPoly);
      ctx.fill();
      [outer, sashInner, glassPoly].forEach(points => {
        trace(points);
        ctx.stroke();
      });
      const drawMiterJoints = (ringOuter, ringInner) => {
        if (ringOuter.length !== ringInner.length) return;
        ctx.beginPath();
        for (let i = 0; i < ringOuter.length; i++) {
          ctx.moveTo(ringOuter[i].x, ringOuter[i].y);
          ctx.lineTo(ringInner[i].x, ringInner[i].y);
        }
        ctx.stroke();
      };
      drawMiterJoints(outer, sashInner);
      drawMiterJoints(sashInner, glassPoly);
    } else {
      const glassBorder = Math.max(1, state.glassBorder * scale);
      const glassX = ox + ft;
      const glassY = oy + ft;
      const glassW = Math.max(0, ow - ft * 2);
      const glassH = Math.max(0, oh - ft * 2);
      const gx = glassX + glassBorder;
      const gy = glassY + glassBorder;
      const gw = Math.max(0, glassW - glassBorder * 2);
      const gh = Math.max(0, glassH - glassBorder * 2);
      ctx.strokeRect(ox, oy, ow, oh);
      ctx.strokeRect(glassX, glassY, glassW, glassH);
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeRect(gx, gy, gw, gh);
      // همان چهار اتصال ۴۵ درجه فریم و چهار اتصال دور شیشه
      ctx.beginPath();
      ctx.moveTo(ox, oy); ctx.lineTo(ox + ft, oy + ft);
      ctx.moveTo(ox + ow, oy); ctx.lineTo(ox + ow - ft, oy + ft);
      ctx.moveTo(ox, oy + oh); ctx.lineTo(ox + ft, oy + oh - ft);
      ctx.moveTo(ox + ow, oy + oh); ctx.lineTo(ox + ow - ft, oy + oh - ft);
      ctx.moveTo(glassX, glassY); ctx.lineTo(gx, gy);
      ctx.moveTo(glassX + glassW, glassY); ctx.lineTo(gx + gw, gy);
      ctx.moveTo(glassX, glassY + glassH); ctx.lineTo(gx, gy + gh);
      ctx.moveTo(glassX + glassW, glassY + glassH); ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();
    }
    ctx.restore();
  }

  // خطوط ابی رو شیشه فریم پنجره
  function drawOpeningLines(
    gx, gy, gw, gh, olType, direction,
    ox, oy, ow, oh, ft, openingType = 'single', isDoor = false
  ) {
    const scale = geom().scale || 1;
    const cx = ox + ow / 2;
    const cy = oy + oh / 2;
    const pad = isDoor ? Math.max(1, ft * 0.70) : ft;
    ctx.save();
    ctx.strokeStyle = state.openingLineColor || '#1672f9';
    ctx.lineWidth = Math.max(2, 5 * scale);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.setLineDash([]);
    function drawV(dir) {
      ctx.beginPath();
      switch (dir) {
        case 'left':
          ctx.moveTo(ox, oy + pad);
          ctx.lineTo(ox + ow - pad / 1.5, cy);
          ctx.lineTo(ox, oy + oh - pad);
          break;
        case 'right':
          ctx.moveTo(ox + ow, oy + pad);
          ctx.lineTo(ox + pad / 2, cy);
          ctx.lineTo(ox + ow, oy + oh - pad);
          break;
        case 'top':
          ctx.moveTo(ox + pad, oy + oh - scale);
          ctx.lineTo(cx, oy + pad / 2);
          ctx.lineTo(ox + ow - pad, oy + oh - scale);
          break;
        case 'bottom':
          ctx.moveTo(ox + pad, oy + scale);
          ctx.lineTo(cx, oy + oh - pad / 2);
          ctx.lineTo(ox + ow - pad, oy + scale);
          break;
      }
      ctx.stroke();
    }
    // خط‌چین و فلش
    function drawDashedArrow(x1, y1, x2, y2) {
      ctx.save();
      ctx.lineWidth = Math.max(1.5, 3 * scale);
      ctx.setLineDash([6 * scale, 5 * scale]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      const a = Math.atan2(y2 - y1, x2 - x1);
      const size = 8 * scale;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 - size * Math.cos(a - Math.PI / 6),
        y2 - size * Math.sin(a - Math.PI / 6)
      );
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 - size * Math.cos(a + Math.PI / 6),
        y2 - size * Math.sin(a + Math.PI / 6)
      );
      ctx.stroke();
      ctx.restore();
    }
    // محوری: لوزی
    if (openingType === 'radial') {
      const diamondPad = Math.max(2 * scale, pad * 0.50);
      ctx.beginPath();
      ctx.moveTo(cx, oy + diamondPad);
      ctx.lineTo(ox + ow - diamondPad, cy);
      ctx.lineTo(cx, oy + oh - diamondPad);
      ctx.lineTo(ox + diamondPad, cy);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      return;
    }
    // فولکس‌واگنی: علامت حرکت کشویی (جهت معکوس)
    if (openingType === 'volkswagen') {
      const dir = direction === 'left' ? 1 : -1;
      const midX = ox + ow / 2;
      const midY = oy + oh / 2;
      const arrowX = direction === 'left'
        ? ox + pad / 2
        : ox + ow - pad / 2;
      const arrowY = cy;
      const arrowSize = 75 * scale;
      const glassLeft = ox + pad;
      const glassRight = ox + ow - pad;
      const glassBottom = oy + oh - pad;
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY);
      ctx.lineTo(arrowX + dir * arrowSize, arrowY - arrowSize);
      ctx.lineTo(arrowX + dir * arrowSize, arrowY + arrowSize);
      ctx.closePath();
      const angle = 20 * Math.PI / 180;
      const length = (midY - (oy + pad)) / Math.cos(angle);
      const sideX = midX +
        (direction === 'left' ? -1 : 1) *
        length * Math.sin(angle);
      ctx.moveTo(midX, oy + pad);
      ctx.lineTo(sideX, midY);
      ctx.moveTo(sideX, midY);
      ctx.lineTo(arrowX, arrowY);
      ctx.moveTo(midX, oy + pad);
      ctx.lineTo(
        direction === 'left' ? glassRight : glassLeft,
        glassBottom
      );
      ctx.stroke();
      ctx.restore();
      return;
    }
    // فرانسوی: دو علامت قرینه
    if (openingType === 'french') {
      const half = ow / 2;
      ctx.beginPath();
      ctx.moveTo(ox + half, oy + pad);
      ctx.lineTo(ox + pad, cy);
      ctx.lineTo(ox + half, oy + oh - pad);
      ctx.moveTo(ox + half, oy + pad);
      ctx.lineTo(ox + ow - pad, cy);
      ctx.lineTo(ox + half, oy + oh - pad);
      ctx.stroke();
      ctx.restore();
      return;
    }
    drawV(direction);
    if (openingType === 'dual') {
      ctx.save();
      ctx.setLineDash([100 * scale, 20 * scale]);
      ctx.beginPath();
      ctx.moveTo(ox + pad, oy + oh - pad);
      ctx.lineTo(cx, oy + pad / 2);
      ctx.lineTo(ox + ow - pad, oy + oh - pad);
      ctx.stroke();
      ctx.restore();
    } else {
      drawV(direction);
    }
    ctx.restore();
  }
  // دستگیره و لولا رو فریم پنجره
  function drawOpeningHardware(
    ox, oy, ow, oh, ft, scale,
    direction, gy, gh, fixed = false,
    openingType = 'single', isDoor = false
  ) {
    const vertical = direction === 'top' || direction === 'bottom';
    const cx = ox + ow / 2;
    const cy = oy + oh / 2;
    const handleW = 25 * 1.5 * scale;
    const handleH = 50 * 1.2 * 1.8 * scale;
    ctx.save();
    ctx.fillStyle = '#ddd';
    ctx.strokeStyle = '#999';
    ctx.lineWidth = Math.max(1, scale);
    function hardwareRect(x, y, w, h) {
      ctx.beginPath();
      ctx.roundRect(
        x - w / 2,
        y - h / 2,
        w,
        h,
        6 * scale
      );
      ctx.fill();
      ctx.stroke();
    }
    function drawHandle(x, y, isVertical = false) {
      if (isVertical) {
        hardwareRect(x, y, handleH, handleW);
        hardwareRect(
          x + 55 * scale,
          y,
          handleH,
          16 * 1.3 * scale
        );
      } else {
        hardwareRect(x, y, handleW, handleH);
        hardwareRect(
          x,
          y + handleH - 55 * scale,
          16 * 1.3 * scale,
          handleH
        );
      }
    }
    if (isDoor) {
      if (!fixed) {
        if (vertical) {
          const hingeY = direction === 'top' ? oy + oh : oy;
          [ox + ow * 0.15, ox + ow * 0.85].forEach(x => {
            drawHinge(x, hingeY, true);
          });
        } else {
          const hingeX = direction === 'left' ? ox : ox + ow;
          [
            oy + oh * 0.15,
            oy + oh * 0.50,
            oy + oh * 0.85
          ].forEach(y => {
            drawHinge(hingeX, y);
          });
        }
        const handleX = vertical
          ? cx
          : (direction === 'left' ? ox + ow - ft / 2 : ox + ft / 2);
        const handleY = vertical
          ? (direction === 'top' ? oy + ft / 2 : oy + oh - ft / 2)
          : cy;
        hardwareRect(
          handleX,
          handleY,
          handleW * 1.3,
          handleH * 1.7
        );
        ctx.save();
        ctx.translate(
          handleX + (direction === 'left' ? 8 * scale : -8 * scale),
          handleY
        );
        const angle = direction === 'left'
          ? Math.PI / 2
          : -Math.PI / 2;
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.roundRect(
          -8 * 1.3 * scale,
          0,
          16 * 1.3 * scale,
          handleH,
          6 * scale
        );
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    function drawHinge(x, y, isVertical = false) {
      if (isVertical) {
        hardwareRect(x - 17.5 * scale, y, 35 * scale, 20 * scale);
        hardwareRect(x + 17.5 * scale, y, 35 * scale, 20 * scale);
      } else {
        hardwareRect(x, y - 17.5 * scale, 20 * scale, 35 * scale);
        hardwareRect(x, y + 17.5 * scale, 20 * scale, 35 * scale);
      }
    }
    // لنگه ثابت، به‌جز پنجره فرانسوی
    if (
      fixed &&
      openingType !== 'french-simple' &&
      openingType !== 'dual'
    ) {
      ctx.restore();
      return;
    }
    // محوری: یراق در مرکز محور
    if (openingType === 'radial') {
      if (direction === 'left') {
        // لولا سمت چپ، دستگیره سمت راست
        drawHandle(ox + ow - ft / 2, cy);
      } else if (direction === 'right') {
        // لولا سمت راست، دستگیره سمت چپ
        drawHandle(ox + ft / 2, cy);
      } else if (direction === 'top') {
        // لولا پایین، دستگیره بالا
        drawHandle(cx, oy + ft / 2, true);
      } else if (direction === 'bottom') {
        // لولا بالا، دستگیره پایین
        drawHandle(cx, oy + oh - ft / 2, true);
      }
      ctx.restore();
      return;
    }
    if (openingType === 'french-simple') {
      const hingeX = direction === 'left' ? ox : ox + ow;
      [oy + oh * 0.15, oy + oh * 0.85].forEach(y => {
        drawHinge(hingeX, y);
      });
      ctx.restore();
      return;
    }
    // فولکس‌واگنی: دستگیره در سمت حرکت
    if (openingType === 'volkswagen') {
      const hx = direction === 'left'
        ? ox + ow - ft / 2
        : ox + ft / 2;
      drawHandle(hx, cy);
      const baseY = cy;
      ctx.restore();
      return;
    }
    // فرانسوی: دو دستگیره و دو مجموعه لولا
    // فرانسوی: دو دستگیره و چهار لولا
    // فرانسوی: دو دستگیره و لولاهای مستقل برای هر لنگه
    if (openingType === 'french') {
      const half = ow / 2;
      // دستگیره‌ها کنار مولین وسط
      drawHandle(ox + half - ft, cy);
      drawHandle(ox + half + ft, cy);
      // لولای سمت چپ، دقیقاً مثل پنجره معمولی
      const leftHingeX = ox;
      [oy + oh * 0.15, oy + oh * 0.85].forEach(y => {
        drawHinge(leftHingeX, y);
      });
      // لولای سمت راست، دقیقاً مثل پنجره معمولی
      const rightHingeX = ox + ow;
      [oy + oh * 0.15, oy + oh * 0.85].forEach(y => {
        drawHinge(rightHingeX, y);
      });
      ctx.restore();
      return;
    }
    // تک‌حالته و دوحالته
    if (vertical) {
      const hingeY = direction === 'top' ? oy + oh : oy;
      [ox + ow * 0.15, ox + ow * 0.85].forEach(x => {
        drawHinge(x, hingeY, true);
      });
      drawHandle(cx, direction === 'top'
        ? oy + ft / 2
        : oy + oh - ft / 2, true);
    } else {
      // جهت چپ/راست نام سمت لولاست؛ دستگیره در سمت مقابل قرار می‌گیرد.
      const hingeX = direction === 'left' ? ox : ox + ow;
      [oy + oh * 0.15, oy + oh * 0.85].forEach(y => {
        drawHinge(hingeX, y);
      });
      const handleX = direction === 'left'
        ? ox + ow - ft / 2
        : ox + ft / 2;
      drawHandle(handleX, cy);
    }
    ctx.restore();
  }
  // یراق فریم‌های چندضلعی روی ضلع واقعی قاب قرار می‌گیرد، نه روی کادر مستطیلی آن.
  function drawShapedOpeningHardware(
    opening, ox, oy, ow, oh, ft, scale,
    frameX, frameY, frameW, frameH, frameThickness
  ) {
    if (opening.fixed && opening.openingType !== 'french-simple' &&
      opening.openingType !== 'dual') return;

    const type = state.shape || 'rectangle';
    const overlap = Math.min(3, ft * 0.15);
    const sashOverlap = Math.max(2.5, ft * 0.22);
    const outerShape = getShapeOutlinePoints(
      type, frameX, frameY, frameW, frameH,
      frameThickness - sashOverlap
    );
    const outer = clipPolygonToRect(
      outerShape, ox - overlap, oy - overlap,
      ox + ow + overlap, oy + oh + overlap
    );
    if (outer.length < 3) return;
    const innerRing = getInsetPoints(outer, ft);
    if (innerRing.length !== outer.length || innerRing.length < 3) return;

    const edgeCenter = index => ({
      a: {
        x: (outer[index].x + innerRing[index].x) / 2,
        y: (outer[index].y + innerRing[index].y) / 2
      },
      b: {
        x: (outer[(index + 1) % outer.length].x + innerRing[(index + 1) % innerRing.length].x) / 2,
        y: (outer[(index + 1) % outer.length].y + innerRing[(index + 1) % innerRing.length].y) / 2
      }
    });
    const sideScore = (edge, side) => {
      const mid = { x: (edge.a.x + edge.b.x) / 2, y: (edge.a.y + edge.b.y) / 2 };
      if (side === 'left') return mid.x;
      if (side === 'right') return -mid.x;
      if (side === 'top') return mid.y;
      return -mid.y;
    };
    const sides = ['left', 'right', 'top', 'bottom'];
    const pickEdge = side => {
      let best = -1, score = Infinity;
      for (let i = 0; i < outer.length; i++) {
        const value = sideScore(edgeCenter(i), side);
        if (value < score) { score = value; best = i; }
      }
      return best;
    };
    const hingeSide = opening.direction || 'left';
    const handleSide = ({
      left: 'right', right: 'left', top: 'bottom', bottom: 'top'
    })[hingeSide] || 'right';
    const hingeIndex = pickEdge(hingeSide);
    const handleIndex = pickEdge(handleSide);
    const pointOnEdge = (index, fraction) => {
      const edge = edgeCenter(index);
      return {
        x: edge.a.x + (edge.b.x - edge.a.x) * fraction,
        y: edge.a.y + (edge.b.y - edge.a.y) * fraction,
        angle: Math.atan2(edge.b.y - edge.a.y, edge.b.x - edge.a.x)
      };
    };

    ctx.save();
    canvasPolygonPath(outer);
    ctx.clip();
    ctx.fillStyle = '#ddd';
    ctx.strokeStyle = '#999';
    ctx.lineWidth = Math.max(1, scale);
    const capsule = (point, length, thickness) => {
      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate(point.angle);
      ctx.beginPath();
      ctx.roundRect(-length / 2, -thickness / 2, length, thickness, thickness / 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const hingeFractions = opening.isDoor ? [0.15, 0.5, 0.85] : [0.18, 0.82];
    if (opening.openingType !== 'radial' &&
      opening.openingType !== 'volkswagen') {
      hingeFractions.forEach(fraction => {
        capsule(pointOnEdge(hingeIndex, fraction), 24 * scale, 8 * scale);
      });
      if (opening.openingType === 'french') {
        hingeFractions.forEach(fraction => {
          capsule(pointOnEdge(handleIndex, fraction), 24 * scale, 8 * scale);
        });
      }
    }

    if (opening.openingType === 'french') {
      const leftHandle = pointOnEdge(handleIndex, 0.42);
      const rightHandle = pointOnEdge(handleIndex, 0.58);
      capsule(leftHandle, (opening.isDoor ? 48 : 38) * scale, 10 * scale);
      capsule(rightHandle, (opening.isDoor ? 48 : 38) * scale, 10 * scale);
    } else {
      capsule(
        pointOnEdge(handleIndex, 0.5),
        (opening.isDoor ? 52 : 38) * scale,
        (opening.isDoor ? 12 : 9) * scale
      );
    }
    ctx.restore();
  }

  function drawCustomGlass(g, inner, glassBorder, mullionWidth) {
    const { x, y, fw, fh } = g;
    const type = state.shape || 'rectangle';
    const vertical = [...state.mullions].sort((a, b) => a.pos - b.pos);
    const horizontal = [...state.horizontalMullions].sort((a, b) => a.pos - b.pos);
    const boundsX = [0, ...vertical.map(m => m.pos), 1];
    const boundsY = [0, ...horizontal.map(m => m.pos), 1];

    // حذف رأس‌های تکراری و نقاط هم‌خط؛ برای برش شکل‌های شیب‌دار
    // مثل ذوزنقه و متوازی‌الاضلاع، چندضلعی هر خانه باید مرتب بماند.
    function cleanPolygon(points) {
      if (!points || points.length < 3) return [];
      const result = [];
      const epsilon = 0.0001;
      for (const point of points) {
        if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
        const previous = result[result.length - 1];
        if (!previous || Math.hypot(point.x - previous.x, point.y - previous.y) > epsilon) {
          result.push({ x: point.x, y: point.y });
        }
      }
      if (result.length > 2 &&
        Math.hypot(result[0].x - result[result.length - 1].x,
          result[0].y - result[result.length - 1].y) <= epsilon) {
        result.pop();
      }
      let changed = true;
      while (changed && result.length >= 3) {
        changed = false;
        for (let i = 0; i < result.length; i++) {
          const a = result[(i + result.length - 1) % result.length];
          const b = result[i];
          const c = result[(i + 1) % result.length];
          const abx = b.x - a.x, aby = b.y - a.y;
          const bcx = c.x - b.x, bcy = c.y - b.y;
          const cross = abx * bcy - aby * bcx;
          const scale = Math.max(1, Math.hypot(abx, aby) + Math.hypot(bcx, bcy));
          if (Math.abs(cross) <= epsilon * scale &&
            abx * bcx + aby * bcy >= -epsilon) {
            result.splice(i, 1);
            changed = true;
            break;
          }
        }
      }
      return result.length >= 3 ? result : [];
    }

    function clipPolygon(points, left, top, right, bottom) {
      const edges = [
        {
          inside: p => p.x >= left - 0.000001,
          intersect: (a, b) => {
            const dx = b.x - a.x;
            const t = Math.abs(dx) < 1e-12 ? 0 : (left - a.x) / dx;
            return { x: left, y: a.y + (b.y - a.y) * t };
          }
        },
        {
          inside: p => p.x <= right + 0.000001,
          intersect: (a, b) => {
            const dx = b.x - a.x;
            const t = Math.abs(dx) < 1e-12 ? 0 : (right - a.x) / dx;
            return { x: right, y: a.y + (b.y - a.y) * t };
          }
        },
        {
          inside: p => p.y >= top - 0.000001,
          intersect: (a, b) => {
            const dy = b.y - a.y;
            const t = Math.abs(dy) < 1e-12 ? 0 : (top - a.y) / dy;
            return { x: a.x + (b.x - a.x) * t, y: top };
          }
        },
        {
          inside: p => p.y <= bottom + 0.000001,
          intersect: (a, b) => {
            const dy = b.y - a.y;
            const t = Math.abs(dy) < 1e-12 ? 0 : (bottom - a.y) / dy;
            return { x: a.x + (b.x - a.x) * t, y: bottom };
          }
        }
      ];
      let result = cleanPolygon(points);
      for (const edge of edges) {
        const input = result;
        result = [];
        if (!input.length) break;
        let previous = input[input.length - 1];
        for (const current of input) {
          const currentInside = edge.inside(current);
          const previousInside = edge.inside(previous);
          if (currentInside) {
            if (!previousInside) result.push(edge.intersect(previous, current));
            result.push(current);
          } else if (previousInside) {
            result.push(edge.intersect(previous, current));
          }
          previous = current;
        }
        result = cleanPolygon(result);
      }
      return result;
    }

    function polygonPath(points) {
      const polygon = cleanPolygon(points);
      if (polygon.length < 3) return false;
      ctx.beginPath();
      ctx.moveTo(polygon[0].x, polygon[0].y);
      for (let i = 1; i < polygon.length; i++) {
        ctx.lineTo(polygon[i].x, polygon[i].y);
      }
      ctx.closePath();
      return true;
    }

    let outline;
    if (type === 'circle' || type === 'ellipse') {
      outline = [];
      for (let i = 0; i < 180; i++) {
        const angle = i * Math.PI * 2 / 180;
        outline.push({
          x: x + fw / 2 + Math.cos(angle) * (type === 'circle' ? Math.min(fw, fh) / 2 : fw / 2),
          y: y + fh / 2 + Math.sin(angle) * (type === 'circle' ? Math.min(fw, fh) / 2 : fh / 2)
        });
      }
    } else {
      outline = shapePoints(type, x, y, fw, fh, 0);
    }
    outline = cleanPolygon(outline);
    const frameInner = cleanPolygon(getInsetPoints(outline, g.t));
    if (frameInner.length < 3) return;

    ctx.save();
    traceShape(type, x, y, fw, fh, g.t);
    ctx.clip();

    for (let r = 0; r < boundsY.length - 1; r++) {
      for (let c = 0; c < boundsX.length - 1; c++) {
        const rowTop = boundsY[r], rowBottom = boundsY[r + 1];
        const colLeft = boundsX[c], colRight = boundsX[c + 1];
        const edges = {
          left: c === 0 || verticalMullionCoversRow(vertical[c - 1], rowTop, rowBottom),
          right: c === vertical.length || verticalMullionCoversRow(vertical[c], rowTop, rowBottom),
          top: r === 0 || horizontalMullionCoversColumn(horizontal[r - 1], colLeft, colRight),
          bottom: r === horizontal.length || horizontalMullionCoversColumn(horizontal[r], colLeft, colRight)
        };
        const left = inner.x + colLeft * inner.w + (c > 0 && edges.left ? mullionWidth / 2 : 0);
        const right = inner.x + colRight * inner.w - (c < vertical.length && edges.right ? mullionWidth / 2 : 0);
        const top = inner.y + rowTop * inner.h + (r > 0 && edges.top ? mullionWidth / 2 : 0);
        const bottom = inner.y + rowBottom * inner.h - (r < horizontal.length && edges.bottom ? mullionWidth / 2 : 0);
        if (right - left <= 0 || bottom - top <= 0) continue;

        const rect = { left, right, top, bottom };
        const pane = clipPolygon(frameInner, left, top, right, bottom);
        if (pane.length < 3 || !polygonPath(pane)) continue;

        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 0.7;
        strokePaneEdges(pane, rect, edges);

        // نوار شیشه با چندضلعی تمیز و رأس‌های یکتا ساخته می‌شود؛
        // این کار مانع پرش یا صفر شدن نوار در اضلاع مورب می‌شود.
        const glass = getInsetPointsSelective(pane, glassBorder, rect, edges);
        if (glass.length < 3 || !polygonPath(glass)) continue;

        ctx.fillStyle = state.glassColor || '#8bd9f7';
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 0.7;
        strokePaneEdges(glass, rect, edges);

        ctx.beginPath();
        for (let i = 0; i < pane.length; i++) {
          const a = pane[i], b = pane[(i + 1) % pane.length];
          const q = glass[i];
          if (!q) continue;
          const onLeft = Math.abs(a.x - rect.left) < 0.75 && Math.abs(b.x - rect.left) < 0.75;
          const onRight = Math.abs(a.x - rect.right) < 0.75 && Math.abs(b.x - rect.right) < 0.75;
          const onTop = Math.abs(a.y - rect.top) < 0.75 && Math.abs(b.y - rect.top) < 0.75;
          const onBottom = Math.abs(a.y - rect.bottom) < 0.75 && Math.abs(b.y - rect.bottom) < 0.75;
          if ((onLeft && !edges.left) || (onRight && !edges.right) ||
            (onTop && !edges.top) || (onBottom && !edges.bottom)) continue;
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(q.x, q.y);
        }
        ctx.stroke();
      }
    }

    if (state.selectedPart === 'glass') {
      ctx.setLineDash([]);
      ctx.strokeStyle = '#1672f9';
      ctx.lineWidth = 3;
      traceShape(type, x, y, fw, fh, g.t + glassBorder);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
  function distributeRoundedDimensions(bounds, total) {
    // هر قسمت مستقل گرد می‌شود؛ خطای اعشاری نباید مقدار ۲۰۰ را به ۱۹۹ تبدیل کند.
    // اگر برای برابر شدن جمع با اندازه کل نیاز به کم‌کردن یک واحد باشد، فقط از
    // قسمتی کم می‌کنیم که بیشتر از حداقل ۲۰۰ سانتی‌متر باشد.
    const raw = bounds.slice(0, -1).map((start, i) =>
      Math.max(0, Number(total) * (bounds[i + 1] - start))
    );
    const values = raw.map(value => Math.max(200, Math.floor(value + 1e-7)));
    let remainder = Math.round(Number(total)) - values.reduce((sum, value) => sum + value, 0);

    const fractions = raw.map((value, index) => ({
      index,
      fraction: value - Math.floor(value + 1e-7)
    }));

    if (remainder > 0) {
      fractions.sort((a, b) => b.fraction - a.fraction || a.index - b.index);
      for (let i = 0; i < remainder; i++) {
        values[fractions[i % fractions.length].index]++;
      }
    } else if (remainder < 0) {
      // کاهش فقط از بخش‌های دارای حاشیه بالاتر از ۲۰۰ مجاز است.
      const reducible = values.map((value, index) => ({
        index,
        slack: value - 200,
        fraction: fractions[index].fraction
      })).filter(item => item.slack > 0)
        .sort((a, b) => a.fraction - b.fraction || b.slack - a.slack);
      let remaining = -remainder;
      while (remaining > 0 && reducible.length) {
        let changed = false;
        for (const item of reducible) {
          if (remaining <= 0) break;
          if (values[item.index] > 200) {
            values[item.index]--;
            remaining--;
            changed = true;
          }
        }
        if (!changed) break;
      }
    }
    return values;
  }

  function drawDimensions(g) {
    const { x, y, fw, fh, t } = g;
    const side = g.side;
    const inner = {
      x: x + t,
      y: y + t,
      w: Math.max(0, fw - 2 * t),
      h: Math.max(0, fh - 2 * t)
    };
    const color = document.body.classList.contains('dark-theme') ? '#FFFFFF' : '#000000';
    const size = Math.max(10, Math.min(14, inner.w * 0.035));
    const isMobile = g.w <= 600;
    const measureScale = getMobileDimensionScale(isMobile);
    const widthOffset = (isMobile ? 48 : 60) * measureScale;
    const heightOffset = (isMobile ? 48 : 60) * measureScale;
    const widthGap = 22.5 * measureScale;
    const heightGap = 22.5 * measureScale;
    const labelSize = 18 * measureScale;
    const tickSize = 10 * measureScale;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = measureScale;
    ctx.setLineDash([]);
    function drawWidth(x1, x2, yy, value, type = 'width', index = null) {
      const mid = (x1 + x2) / 2;
      const gap = Math.min((x2 - x1) / 2, widthGap);
      line(x1, yy, mid - gap, yy);
      line(mid + gap, yy, x2, yy);
      line(x1, yy - tickSize, x1, yy + tickSize);
      line(x2, yy - tickSize, x2, yy + tickSize);
      dimensionText(String(value), mid, yy, labelSize, type, index);
    }
    function drawHeight(yy1, yy2, xx, value, type = 'height', index = null) {
      const mid = (yy1 + yy2) / 2;
      const gap = Math.min((yy2 - yy1) / 2, heightGap);
      line(xx, yy1, xx, mid - gap);
      line(xx, mid + gap, xx, yy2);
      line(xx - tickSize, yy1, xx + tickSize, yy1);
      line(xx - tickSize, yy2, xx + tickSize, yy2);
      ctx.save();
      ctx.translate(xx - 15 * measureScale, mid);
      ctx.rotate(-Math.PI / 2);
      text(String(value), 0, 16 * measureScale, labelSize);
      ctx.restore();
      dimensionLabels.push({
        x: xx - 15 * measureScale, y: mid, type, index,
        value: Number(value), radius: 20 * measureScale
      });
    }
    // فریم اصلی
    if (side && side.direction === 'bottom') {
      drawWidth(x, x + fw, y - widthOffset, state.width);
    } else {
      drawWidth(x, x + fw, y + fh + widthOffset, state.width);
    }
    drawHeight(y, y + fh, x - heightOffset, state.height);
    // فریم جدید
    if (side) {
      const s = side;
      const sideWidth = state.sideFrames[0].width;
      const sideHeight = state.sideFrames[0].height;
      drawWidth(s.x, s.x + s.fw, s.y + s.fh + widthOffset, sideWidth);
      drawHeight(s.y, s.y + s.fh, s.x + s.fw + (isMobile ? 24 * measureScale : 40), sideHeight);
      // اندازه پروفیل رابط تک‌خطی بین دو فریم
      const connectorWidth = Number(state.sideFrames[0].connectorWidth) || 78;
      if (s.direction === 'right') {
        const c = s.connector;
        drawWidth(c.x, c.x + c.w, c.y - (isMobile ? 18 * measureScale : 24), connectorWidth, 'connectorWidth');
      } else if (s.direction === 'bottom') {
        const c = s.connector;
        drawHeight(c.y, c.y + c.h, c.x + c.w + (isMobile ? 18 * measureScale : 24), connectorWidth, 'connectorWidth');
      }
    }
    // موقعیت مولین‌های داخل شیشه لنگه بازشو را به همان اندازه‌گذاری بیرونی اضافه می‌کنیم.
    // خط اندازه‌گیری جدید رسم نمی‌شود؛ همه موقعیت‌ها روی خط موجود ادغام می‌شوند.
    const openingVerticalPositions = [];
    const openingHorizontalPositions = [];
    const scale = geom().scale || 1;
    state.openings.forEach(o => {
      const b = getOpeningBounds(o, inner);
      if (b.w <= 0 || b.h <= 0 || !o.children) return;
      let ox = b.x;
      let oy = b.y;
      let ow = b.w;
      let oh = b.h;
      const ft = Math.max(1, state.sashFrame * scale);
      const overlap = Math.min(3, ft * 0.15);
      if (!b.leftM) { ox -= overlap; ow += overlap; }
      if (!b.rightM) ow += overlap;
      if (!b.topM) { oy -= overlap; oh += overlap; }
      if (!b.bottomM) oh += overlap;
      const glassX = ox + ft;
      const glassY = oy + ft;
      const glassW = Math.max(0, ow - ft * 2);
      const glassH = Math.max(0, oh - ft * 2);
      const gx = glassX + state.glassBorder;
      const gy = glassY + state.glassBorder;
      const gw = Math.max(0, glassW - state.glassBorder * 2);
      const gh = Math.max(0, glassH - state.glassBorder * 2);
      if (gw <= 0 || gh <= 0) return;
      (o.children.mullions || []).forEach(m => {
        const px = gx + Math.max(0, Math.min(1, m.pos)) * gw;
        openingVerticalPositions.push((px - x) / fw);
      });
      (o.children.horizontalMullions || []).forEach(m => {
        const py = gy + Math.max(0, Math.min(1, m.pos)) * gh;
        openingHorizontalPositions.push((py - y) / fh);
      });
    });
    // اندازه ستون‌ها: مولین‌های فریم اصلی و لنگه روی یک خط اندازه‌گیری مشترک
    const verticalBounds = [
      0,
      ...state.mullions.map(m => m.pos),
      ...openingVerticalPositions,
      1
    ].filter(Number.isFinite).map(v => Math.max(0, Math.min(1, v)))
      .sort((a, b) => a - b)
      .filter((v, i, arr) => i === 0 || Math.abs(v - arr[i - 1]) > 0.002);
    if (verticalBounds.length > 2) {
      const columnY = side?.direction === 'bottom' ? y - (isMobile ? 22 * measureScale : 30) : y + fh + (isMobile ? 22 * measureScale : 30);
      const columnValues = distributeRoundedDimensions(verticalBounds, state.width);
      verticalBounds.slice(0, -1).forEach((b, i) => {
        const r = verticalBounds[i + 1];
        const sx = x + b * fw;
        const ex = x + r * fw;
        drawWidth(sx, ex, columnY, columnValues[i], 'column', i);
      });
    }
    // اندازه ردیف‌ها: مولین‌های فریم اصلی و لنگه روی یک خط اندازه‌گیری مشترک
    const horizontalBounds = [
      0,
      ...state.horizontalMullions.map(m => m.pos),
      ...openingHorizontalPositions,
      1
    ].filter(Number.isFinite).map(v => Math.max(0, Math.min(1, v)))
      .sort((a, b) => a - b)
      .filter((v, i, arr) => i === 0 || Math.abs(v - arr[i - 1]) > 0.002);
    if (horizontalBounds.length > 2) {
      const rowX = x - (isMobile ? 22 * measureScale : (side?.direction === 'bottom' ? 15 : 30));
      const rowValues = distributeRoundedDimensions(horizontalBounds, state.height);
      horizontalBounds.slice(0, -1).forEach((b, i) => {
        const next = horizontalBounds[i + 1];
        const sy = y + b * fh;
        const ey = y + next * fh;
        drawHeight(sy, ey, rowX, rowValues[i], 'row', i);
      });
    }
    ctx.restore();
  }
  function renderSettings() {
    const box = $('partSettings');
    if (!box) return;
    const selectHTML = (title, options, selected, attr, getName = o => typeof o === 'object' ? o.name : o) => {
      const current = options.find(o => getName(o) === selected) || options[0];
      return `
        <div class="setting-field">
          <div class="option-title">${title}</div>
          <div class="custom-select">
            <button type="button" class="option-btn" data-toggle="${attr}"><span>${getName(current)}</span><i class="ti ti-chevron-down"></i></button>
            <div class="custom-select-menu">${options.map(o => { const value = getName(o); return `<button type="button" class="custom-option ${value === selected ? 'active' : ''}" data-value="${value}" data-type="${attr}">${value}</button>`; }).join('')}</div>
          </div>
        </div>`;
    };
    const opening = state.selected?.type === 'opening' ? state.openings[state.selected.index] : null;
    if (state.selectedPart === 'connection') {
      const side = state.sideFrames[0];
      const connectionOptions = [
        { name: 'لوله و آپاتور - عرض ۷۸', width: 78 },
        { name: 'اتصال ۱۳۵ - عرض ۶۳', width: 63 },
        { name: 'اتصال ۹۰ - عرض ۱۳۰', width: 130 },
        { name: 'اتصال قاب - عرض ۳', width: 3 },
        { name: 'ارتفاع دهنده ۳۵ - عرض ۳۵', width: 35 }
      ];
      const current = connectionOptions.find(o => o.width === (Number(side?.connectorWidth) || 78)) || connectionOptions[0];
      box.innerHTML = `<div class="part-heading">تنظیمات اتصال</div>
        ${selectHTML('نوع اتصال و عرض', connectionOptions, current.name, 'connectionType')}`;
    } else if (state.selectedPart === 'frame') {
      box.innerHTML = `<div class="part-heading">تنظیمات فریم</div>
        ${selectHTML('مدل فریم', frameOptions, state.frameType, 'frame')}
        ${selectHTML('رکوب', rekoubOptions, state.frameRekoub, 'rekoub')}`;
    } else if (state.selectedPart === 'openingFrame' || opening && state.selectedPart === 'openingFrame') {
      box.innerHTML = `<div class="part-heading">${opening?.isDoor ? 'تنظیمات فریم در' : 'تنظیمات فریم پنجره'}</div>
        ${selectHTML('نوع سش', sashOptions, opening?.sashType || (opening?.isDoor ? 'سش در' : 'سش پنجره'), 'sash')}
        ${selectHTML('یراق', hardwareOptions, opening?.hardware || hardwareOptions[0], 'hardware')}
        ${selectHTML('نوع یراق', hardwareTypeOptions, opening?.hardwareType || hardwareTypeOptions[0], 'hardwareType')}
        ${selectHTML('توری', meshOptions, opening?.meshType || state.meshType, 'openingMesh')}
        ${selectHTML('قفل', lockOptions, opening?.lockType || lockOptions[0], 'lock')}`;
    } else if (state.selected?.type === 'panel' && state.panels[state.selected.index]) {
      const panel = state.panels[state.selected.index];
      const panelOptions = panelSizeOptions.map(size => ({ name: `پنل ${size}`, size }));
      const currentSize = Number(panel.panelSize) || 120;
      const currentPanelName = (panelOptions.find(o => Math.abs(o.size - currentSize) < 0.01) || panelOptions[1]).name;
      box.innerHTML = `<div class="part-heading">تنظیمات پنل</div>
        ${selectHTML('پنل', panelTypeOptions, panel.panelType || state.panelType, 'panelType')}
        ${selectHTML('اندازه پنل', panelOptions, currentPanelName, 'panelSize')}
        ${selectHTML('زهوار', beadOptions, panel.beadType || state.beadType, 'panelBead')}`;
    } else if (state.selectedPart === 'glass' || state.selectedPart === 'openingGlass') {
      box.innerHTML = `<div class="part-heading">تنظیمات شیشه</div>
        ${selectHTML('ترکیب و رنگ شیشه', glassOptions, state.glassType, 'glass')}
        ${selectHTML('توری', meshOptions, state.meshType, 'mesh')}
        ${selectHTML('زهوار', beadOptions, state.beadType, 'bead')}`;
    } else if (state.selectedPart === 'mullion' || state.selectedPart === 'horizontalMullion') {
      box.innerHTML = `<div class="part-heading">تنظیمات مولین</div>${selectHTML('مولین', mullionOptions, state.mullionType, 'mullionType')}`;
    } else {
      box.innerHTML = '<p class="hint">برای تنظیم فریم، پنجره یا در، شیشه، مولین یا پنل روی همان قسمت در نقشه کلیک کنید.</p>';
      return;
    }
    box.querySelectorAll('[data-toggle]').forEach(btn => btn.addEventListener('click', () => {
      const menu = btn.nextElementSibling, open = menu.classList.contains('open');
      box.querySelectorAll('.custom-select-menu').forEach(m => m.classList.remove('open'));
      box.querySelectorAll('.option-btn').forEach(b => b.classList.remove('open'));
      if (!open) { menu.classList.add('open'); btn.classList.add('open'); }
    }));
    box.querySelectorAll('.custom-option').forEach(btn => btn.addEventListener('click', () => {
      const value = btn.dataset.value, type = btn.dataset.type;
      saveHistory();
      if (type === 'connectionType') {
        const option = [
          { name: 'لوله و آپاتور - عرض ۷۸', width: 78 },
          { name: 'اتصال ۱۳۵ - عرض ۶۳', width: 63 },
          { name: 'اتصال ۹۰ - عرض ۱۳۰', width: 130 },
          { name: 'اتصال قاب - عرض ۳', width: 3 },
          { name: 'ارتفاع دهنده ۳۵ - عرض ۳۵', width: 35 }
        ].find(o => o.name === value);
        if (option && state.sideFrames[0]) {
          state.sideFrames[0].connectorType = option.name;
          state.sideFrames[0].connectorWidth = option.width;
        }
      }
      else if (type === 'frame') { const option = frameOptions.find(o => o.name === value); if (option) { state.frameType = option.name; state.frame = option.size; } }
      else if (type === 'rekoub') state.frameRekoub = value;
      else if (type === 'mullionType') { state.mullionType = value; state.mullionWidth = value === 'مولین متحرک' ? 20 : 40; }
      else if (type === 'panelType') { state.panelType = value; const panel = state.panels[state.selected?.index]; if (panel) panel.panelType = value; }
      else if (type === 'panelBead') { const panel = state.panels[state.selected?.index]; if (panel) panel.beadType = value; }
      else if (type === 'panelSize') { const match = value.match(/[0-9۰-۹]+(?:[.٫][0-9۰-۹]+)?/); if (match && state.selected?.type === 'panel') { const normalized = match[0].replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace('٫', '.'); const panel = state.panels[state.selected.index]; if (panel) panel.panelSize = Number(normalized); } }
      else if (type === 'glass') { const option = glassOptions.find(o => o.name === value); if (option) { state.glassType = option.name; state.glassColor = option.color; } }
      else if (type === 'mesh') state.meshType = value;
      else if (type === 'bead') state.beadType = value;
      else if (opening) {
        if (type === 'sash') opening.sashType = value;
        else if (type === 'hardware') opening.hardware = value;
        else if (type === 'hardwareType') opening.hardwareType = value;
        else if (type === 'openingMesh') opening.meshType = value;
        else if (type === 'lock') opening.lockType = value;
      }
      renderSettings(); draw();
    }));
  }
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function nestedHitAt(p) {
    const context = nestedContextAt(p);
    if (!context) return null;
    const parent = context.parent;
    const area = context.area;
    const children = ensureNestedChildren(parent);
    const scale = geom().scale || 1;
    const vertical = children.mullions || [];
    const horizontal = children.horizontalMullions || [];
    // پنجره‌های داخلی اولویت دارند تا اجزای داخل شیشهٔ آن‌ها قابل انتخاب باشند.
    for (let i = children.openings.length - 1; i >= 0; i--) {
      const o = children.openings[i];
      const lm = vertical.find(m => m.id === o.leftId);
      const rm = vertical.find(m => m.id === o.rightId);
      const tm = horizontal.find(m => m.id === o.topId);
      const bm = horizontal.find(m => m.id === o.bottomId);
      const leftRatio = lm ? lm.pos : 0;
      const rightRatio = rm ? rm.pos : 1;
      const topRatio = tm ? tm.pos : 0;
      const bottomRatio = bm ? bm.pos : 1;
      const ox = area.x + leftRatio * area.w;
      const oy = area.y + topRatio * area.h;
      const ow = Math.max(0, (rightRatio - leftRatio) * area.w);
      const oh = Math.max(0, (bottomRatio - topRatio) * area.h);
      if (p.x < ox || p.x > ox + ow || p.y < oy || p.y > oy + oh) continue;
      const edge = Math.max(5, state.sashFrame * scale * .25);
      if (p.x <= ox + edge || p.x >= ox + ow - edge ||
        p.y <= oy + edge || p.y >= oy + oh - edge) {
        return { type: 'nestedOpening', index: i, nestedParent: parent, nestedArea: area, nestedId: o.id };
      }
    }
    for (let i = vertical.length - 1; i >= 0; i--) {
      const m = vertical[i];
      const mx = area.x + m.pos * area.w;
      // برای مولین عمودی، محدودهٔ واقعی بر اساس مولین‌های افقی است.
      const topM = horizontal.find(v => v.id === m.topId);
      const bottomM = horizontal.find(v => v.id === m.bottomId);
      const y1 = area.y + (topM ? topM.pos : 0) * area.h;
      const y2 = area.y + (bottomM ? bottomM.pos : 1) * area.h;
      if (Math.abs(p.x - mx) <= Math.max(10, state.mullionWidth * scale / 2) &&
        p.y >= y1 - 4 && p.y <= y2 + 4) {
        return { type: 'nestedMullion', index: i, nestedParent: parent, nestedArea: area, nestedId: m.id };
      }
    }
    for (let i = horizontal.length - 1; i >= 0; i--) {
      const m = horizontal[i];
      const my = area.y + m.pos * area.h;
      const leftM = vertical.find(v => v.id === m.leftId);
      const rightM = vertical.find(v => v.id === m.rightId);
      const x1 = area.x + (leftM ? leftM.pos : 0) * area.w;
      const x2 = area.x + (rightM ? rightM.pos : 1) * area.w;
      if (Math.abs(p.y - my) <= Math.max(10, state.mullionWidth * scale / 2) &&
        p.x >= x1 - 4 && p.x <= x2 + 4) {
        return { type: 'nestedHorizontalMullion', index: i, nestedParent: parent, nestedArea: area, nestedId: m.id };
      }
    }
    for (let i = children.panels.length - 1; i >= 0; i--) {
      const panel = children.panels[i];
      const lm = vertical.find(m => m.id === panel.leftId);
      const rm = vertical.find(m => m.id === panel.rightId);
      const tm = horizontal.find(m => m.id === panel.topId);
      const bm = horizontal.find(m => m.id === panel.bottomId);
      const x1 = area.x + (lm ? lm.pos : 0) * area.w;
      const x2 = area.x + (rm ? rm.pos : 1) * area.w;
      const y1 = area.y + (tm ? tm.pos : 0) * area.h;
      const y2 = area.y + (bm ? bm.pos : 1) * area.h;
      if (p.x >= x1 && p.x <= x2 && p.y >= y1 && p.y <= y2) {
        return { type: 'nestedPanel', index: i, nestedParent: parent, nestedArea: area, nestedId: panel.id };
      }
    }
    return null;
  }
  function hit(p) {
    const nestedFound = nestedHitAt(p);
    if (nestedFound) return nestedFound;
    const g = geom();
    const inner = getInner();
    for (let i = state.openings.length - 1; i >= 0; i--) {
      const b = getOpeningBounds(state.openings[i], inner);
      const scale = g.scale || 1;
      const ft = Math.max(1, state.sashFrame * (state.openings[i].isDoor ? 1.45 : 1) * scale);
      const gb = Math.max(1, state.glassBorder * scale);
      const overlap = Math.min(3, ft * 0.15);
      const ox = b.x - (!b.leftM ? overlap : 0);
      const oy = b.y - (!b.topM ? overlap : 0);
      const ow = b.w + (!b.leftM ? overlap : 0) + (!b.rightM ? overlap : 0);
      const oh = b.h + (!b.topM ? overlap : 0) + (!b.bottomM ? overlap : 0);
      if (p.x < ox || p.x > ox + ow || p.y < oy || p.y > oy + oh) continue;
      if ((state.shape || 'rectangle') !== 'rectangle' && !pointInShape(p, g.x, g.y, g.fw, g.fh, g.t)) continue;
      // لبه بیرونی برای جابه‌جایی بازشو حفظ می‌شود
      if (
        p.x <= ox + 5 || p.x >= ox + ow - 5 ||
        p.y <= oy + 5 || p.y >= oy + oh - 5
      ) return { type: 'opening', index: i };
      const gx = ox + ft + gb;
      const gy = oy + ft + gb;
      const gw = Math.max(0, ow - 2 * (ft + gb));
      const gh = Math.max(0, oh - 2 * (ft + gb));
      if (p.x >= gx && p.x <= gx + gw &&
        p.y >= gy && p.y <= gy + gh) {
        return { type: 'openingGlass', index: i };
      }
      return { type: 'openingFrame', index: i };
    }
    for (let i = state.mullions.length - 1; i >= 0; i--) {
      const m = state.mullions[i];
      const mx = g.x + m.pos * g.fw;
      const range = getMullionRange(m, 'vertical');
      if (
        Math.abs(p.x - mx) < Math.max(12, state.mullionWidth * g.scale) &&
        p.y >= inner.y + range.first * inner.h - 4 &&
        p.y <= inner.y + range.last * inner.h + 4
      ) return { type: 'mullion', index: i };
    }
    for (let i = state.horizontalMullions.length - 1; i >= 0; i--) {
      const m = state.horizontalMullions[i];
      const my = g.y + m.pos * g.fh;
      const range = getMullionRange(m, 'horizontal');
      if (
        Math.abs(p.y - my) < 12 &&
        p.x >= inner.x + range.first * inner.w - 4 &&
        p.x <= inner.x + range.last * inner.w + 4
      ) return { type: 'horizontalMullion', index: i };
    }
    // پنل‌ها قبل از شیشه بررسی می‌شوند تا با کلیک روی پنل، خود پنل انتخاب شود.
    for (let i = state.panels.length - 1; i >= 0; i--) {
      const panel = state.panels[i];
      const lm = state.mullions.find(m => m.id === panel.leftId);
      const rm = state.mullions.find(m => m.id === panel.rightId);
      const tm = state.horizontalMullions.find(m => m.id === panel.topId);
      const bm = state.horizontalMullions.find(m => m.id === panel.bottomId);
      const mw = Math.max(3, state.mullionWidth * (g.scale || 1));
      const gb = Math.max(1, state.glassBorder * (g.scale || 1));
      const left = (lm ? g.x + lm.pos * g.fw + mw / 2 : inner.x) + gb;
      const right = (rm ? g.x + rm.pos * g.fw - mw / 2 : inner.x + inner.w) - gb;
      const top = (tm ? g.y + tm.pos * g.fh + mw / 2 : inner.y) + gb;
      const bottom = (bm ? g.y + bm.pos * g.fh - mw / 2 : inner.y + inner.h) - gb;
      if (p.x >= left && p.x <= right && p.y >= top && p.y <= bottom) {
        return { type: 'panel', index: i };
      }
    }
    if (g.side?.connector) {
      const c = g.side.connector;
      if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) {
        return { type: 'connection' };
      }
    }
    if (g.side) {
      const st = g.side.t;
      if (p.x >= g.side.x + st && p.x <= g.side.x + g.side.fw - st && p.y >= g.side.y + st && p.y <= g.side.y + g.side.fh - st) return { type: 'glass' };
      if (p.x >= g.side.x && p.x <= g.side.x + g.side.fw && p.y >= g.side.y && p.y <= g.side.y + g.side.fh) return { type: 'frame' };
    }
    if (pointInShape(p, g.x, g.y, g.fw, g.fh, g.t)) return { type: 'glass' };
    if (pointInShape(p, g.x, g.y, g.fw, g.fh)) return { type: 'frame' };
    return null;
  }
  let messageTimer = null;
  let removeTimer = null;
  function showMessage(textMsg, type = "success", timer = 3000) {
    document.querySelector(".wd-system-message")?.remove();
    clearTimeout(messageTimer);
    clearTimeout(removeTimer);
    const icons = {
      success: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="m7.5 12 3 3 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      error: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="m9 9 6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
      warning: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 24 24"><path d="M10.3 3.8a2 2 0 0 1 3.4 0l8 14A2 2 0 0 1 20 20.8H4a2 2 0 0 1-1.7-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v4m0 3h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
      info: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5m0-8h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`
    };
    const message = document.createElement("div");
    message.className = "wd-system-message";
    message.setAttribute("role", type === "error" ? "alert" : "status");
    message.setAttribute("aria-live", type === "error" ? "assertive" : "polite");
    const box = document.createElement("div");
    box.className = `wd-system-message-box ${type}`;
    const icon = document.createElement("div");
    icon.className = `wd-system-message-icon ${type}`;
    icon.innerHTML = `
  <span>${icons[type] || icons.success}</span>
  <i class="wd-message-ring"></i>
`;
    const text = document.createElement("div");
    text.className = "wd-system-message-text";
    text.textContent = typeof convertNumbersToPersian === "function"
      ? convertNumbersToPersian(String(textMsg))
      : String(textMsg);
    box.append(icon, text);
    message.appendChild(box);

    // دیالوگ‌های showModal در لایهٔ بالایی مرورگر هستند؛ پیام را داخل
    // آخرین دیالوگ باز قرار می‌دهیم تا حتی روی فرم و مدال هم دیده شود.
    const openDialogs = document.querySelectorAll("dialog[open]");
    const messageHost = openDialogs.length
      ? openDialogs[openDialogs.length - 1]
      : document.body;
    messageHost.appendChild(message);

    requestAnimationFrame(() => message.classList.add("show"));
    messageTimer = setTimeout(() => {
      message.classList.remove("show");
      message.classList.add("is-hiding");
      removeTimer = setTimeout(() => {
        message.remove();
      }, 360);
    }, timer);
  }
  function clearGesture(e) {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) pinchStart = null;
    if (!activePointers.size) panStart = null;
  }
  // اعتبارسنجی جابجایی فقط در همان گرید/ردیف یا ستون انجام می‌شود.
  // مولین‌هایی که بازهٔ عمودی/افقی مشترک ندارند، همسایهٔ یکدیگر نیستند.
  function canMoveMullionWithoutCrossing(
    list,
    id,
    nextPos,
    axis = 'vertical',
    clearGap = 40,
    boundaryList = [],
    dimensionOverride = null
  ) {
    if (!Array.isArray(list)) return false;
    const current = list.find(item => item.id === id);
    if (!current) return false;

    const isVertical = axis !== 'horizontal';
    const firstKey = isVertical ? 'topId' : 'leftId';
    const lastKey = isVertical ? 'bottomId' : 'rightId';
    const spanOf = item => {
      const firstBoundary = boundaryList.find(v => v.id === item[firstKey]);
      const lastBoundary = boundaryList.find(v => v.id === item[lastKey]);
      const a = firstBoundary ? Number(firstBoundary.pos) : 0;
      const b = lastBoundary ? Number(lastBoundary.pos) : 1;
      return { low: Math.min(a, b), high: Math.max(a, b) };
    };
    const currentSpan = spanOf(current);
    const sameGrid = list.filter(item => {
      if (item.id === id) return false;
      const span = spanOf(item);
      return Math.min(currentSpan.high, span.high) -
        Math.max(currentSpan.low, span.low) > 0.0001;
    }).sort((a, b) => a.pos - b.pos);

    const dimension = Number(dimensionOverride) > 0
      ? Number(dimensionOverride)
      : (isVertical ? state.width : state.height);
    if (!(dimension > 0)) return false;
    // فاصلهٔ خالص مولین تا مولین مجاور: حداقل ۲۰۰ سانتی‌متر
    // فاصلهٔ خالص مولین تا فریم اصلی نیز مستقل از عرض پروفیل، حداقل ۲۰۰ سانتی‌متر است.
    const gapUnits = Number(clearGap || 0);
    const previous = sameGrid.filter(item => item.pos < current.pos).pop();
    const next = sameGrid.find(item => item.pos > current.pos);
    const lowerUnits = previous ? previous.pos * dimension + gapUnits : gapUnits;
    const upperUnits = next ? next.pos * dimension - gapUnits : dimension - gapUnits;
    const nextUnits = nextPos * dimension;
    const epsilon = 1e-7;
    return nextUnits >= lowerUnits - epsilon && nextUnits <= upperUnits + epsilon;
  }
  function getMullionMoveBounds(
    list,
    current,
    axis = 'vertical',
    clearGap = 200,
    boundaryList = [],
    dimensionOverride = null
  ) {
    if (!Array.isArray(list) || !current) return { lower: 0, upper: 1 };
    const isVertical = axis !== 'horizontal';
    const firstKey = isVertical ? 'topId' : 'leftId';
    const lastKey = isVertical ? 'bottomId' : 'rightId';
    const spanOf = item => {
      const firstBoundary = boundaryList.find(v => v.id === item[firstKey]);
      const lastBoundary = boundaryList.find(v => v.id === item[lastKey]);
      const a = firstBoundary ? Number(firstBoundary.pos) : 0;
      const b = lastBoundary ? Number(lastBoundary.pos) : 1;
      return { low: Math.min(a, b), high: Math.max(a, b) };
    };
    const currentSpan = spanOf(current);
    const sameGrid = list.filter(item => {
      if (item.id === current.id) return false;
      const span = spanOf(item);
      return Math.min(currentSpan.high, span.high) -
        Math.max(currentSpan.low, span.low) > 0.0001;
    }).sort((a, b) => a.pos - b.pos);
    const dimension = Number(dimensionOverride) > 0
      ? Number(dimensionOverride)
      : (isVertical ? state.width : state.height);
    if (!(dimension > 0)) return { lower: 0, upper: 1 };
    const gapUnits = Number(clearGap || 0);
    const previous = sameGrid.filter(item => item.pos < current.pos).pop();
    const next = sameGrid.find(item => item.pos > current.pos);
    const lowerUnits = previous ? previous.pos * dimension + gapUnits : gapUnits;
    const upperUnits = next ? next.pos * dimension - gapUnits : dimension - gapUnits;
    // محدوده را روی گام ۵ واحدی رو به داخل گرد می‌کنیم؛ فاصله هرگز کمتر از حداقل نمی‌شود.
    const lowerSnapped = Math.ceil((lowerUnits - 1e-7) / 5) * 5;
    const upperSnapped = Math.floor((upperUnits + 1e-7) / 5) * 5;
    return {
      lower: lowerSnapped / dimension,
      upper: upperSnapped / dimension
    };
  }
  function canInsertMullion(list, item, axis, boundaryList, dimension) {
    const probe = { ...item, id: `__probe_${item.id}` };
    const testList = [...list, probe];
    return canMoveMullionWithoutCrossing(
      testList, probe.id, probe.pos, axis, 200, boundaryList, dimension
    );
  }
  // جابه‌جایی مولین نباید دهانه پنجره را کمتر از ۲۵۰ یا دهانه در را کمتر از ۳۰۰ کند.
  function canMoveMullionWithoutShrinkingOpenings(item, nextPos, axis) {
    if (!item || !Number.isFinite(nextPos)) return false;
    const oldPos = item.pos;
    const boundaryKey = axis === 'vertical' ? ['leftId', 'rightId'] : ['topId', 'bottomId'];
    const affectedOpenings = state.openings.filter(opening =>
      boundaryKey.some(key => opening[key] === item.id)
    );
    if (!affectedOpenings.length) return true;

    item.pos = nextPos;
    const valid = affectedOpenings.every(opening => {
      const clearance = getOpeningCellClearance(opening);
      const minimum = opening.isDoor ? 300 : 250;
      return clearance.width >= minimum && clearance.height >= minimum;
    });
    item.pos = oldPos;
    return valid;
  }
  function endDrag(e) {
    pendingOpeningDrag = null;
    if (!state.drag) return;
    const drag = state.drag;
    if (drag.type === 'mullion' && Number.isFinite(drag.previewPos)) {
      const item = state.mullions[drag.index];
      if (
        item &&
        canMoveMullionWithoutCrossing(
          state.mullions,
          item.id,
          drag.previewPos,
          'vertical', 200, state.horizontalMullions
        ) &&
        canMoveMullionWithoutShrinkingOpenings(item, drag.previewPos, 'vertical')
      ) {
        item.pos = drag.previewPos;
      } else {
        const openingBlocked = item && !canMoveMullionWithoutShrinkingOpenings(item, drag.previewPos, 'vertical');
        showMessage(
          openingBlocked
            ? 'امکان جابه‌جایی مولین وجود ندارد؛ چون دهانه پنجره باید حداقل ۲۵۰ سانتی‌متر و دهانه در باید حداقل ۳۰۰ سانتی‌متر باقی بماند.'
            : 'محدودیت فاصله رعایت نشده است؛ فاصلهٔ مولین تا مولین مجاور و فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد.',
          'error'
        );
        state.history.pop();
      }
    } else if (
      drag.type === 'horizontalMullion' &&
      Number.isFinite(drag.previewPos)
    ) {
      const item = state.horizontalMullions[drag.index];
      if (
        item &&
        canMoveMullionWithoutCrossing(
          state.horizontalMullions,
          item.id,
          drag.previewPos,
          'horizontal', 200, state.mullions
        ) &&
        canMoveMullionWithoutShrinkingOpenings(item, drag.previewPos, 'horizontal')
      ) {
        item.pos = drag.previewPos;
      } else {
        const openingBlocked = item && !canMoveMullionWithoutShrinkingOpenings(item, drag.previewPos, 'horizontal');
        showMessage(
          openingBlocked
            ? 'امکان جابه‌جایی مولین وجود ندارد؛ چون دهانه پنجره باید حداقل ۲۵۰ سانتی‌متر و دهانه در باید حداقل ۳۰۰ سانتی‌متر باقی بماند.'
            : 'محدودیت فاصله رعایت نشده است؛ فاصلهٔ مولین تا مولین مجاور و فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد.',
          'error'
        );
        state.history.pop();
      }
    } else if (drag.type === 'opening' && e) {
      const gp = glassAt(point(e));
      if (gp) {
        const cell = getCellAt(gp);
        const movingOpening = state.openings[drag.index];
        // خانه مقصد باید کاملاً خالی باشد؛ پنل، پنجره یا درِ دیگری مانع جابه‌جایی است.
        const occupiedByOpening = state.openings.some((opening, i) =>
          i !== drag.index && sameCell(opening, cell)
        );
        const occupiedByPanel = state.panels.some(panel => sameCell(panel, cell));
        if (cell && !occupiedByOpening && !occupiedByPanel && movingOpening &&
          canPlaceOpeningInCell(cell, !!movingOpening.isDoor)) {
          Object.assign(movingOpening, cell);
        } else if (cell && (occupiedByOpening || occupiedByPanel)) {
          showMessage('این گرید پر است؛ امکان جابه‌جایی فریم پنجره یا در به این قسمت وجود ندارد.', 'error');
          state.history.pop();
        } else if (movingOpening) {
          state.history.pop();
        }
      }
    } else if (drag.type === 'panel' && e) {
      const gp = glassAt(point(e));
      if (gp) {
        const cell = getCellAt(gp);
        const occupiedByPanel = state.panels.some((panel, i) =>
          i !== drag.index && sameCell(panel, cell)
        );
        const occupiedByOpening = state.openings.some(opening => sameCell(opening, cell));
        if (cell && !occupiedByPanel && !occupiedByOpening) {
          Object.assign(state.panels[drag.index], cell);
        } else if (cell && (occupiedByPanel || occupiedByOpening)) {
          showMessage('این گرید پر است؛ امکان جابه‌جایی پنل به این قسمت وجود ندارد.', 'error');
          state.history.pop();
        }
      }
    } else if (
      drag.type === 'nestedMullion' &&
      Number.isFinite(drag.previewPos)
    ) {
      const list = ensureNestedChildren(drag.nestedParent).mullions;
      const item = list.find(m => m.id === drag.nestedId);
      if (
        item &&
        canMoveMullionWithoutCrossing(list, item.id, drag.previewPos, 'vertical', 200, ensureNestedChildren(drag.nestedParent).horizontalMullions, drag.nestedArea.w / Math.max(0.01, geom().scale))
      ) {
        item.pos = drag.previewPos;
      } else {
        showMessage(
          'محدودیت فاصله رعایت نشده است؛ فاصلهٔ مولین تا مولین مجاور و فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد.',
          'error'
        );
        state.history.pop();
      }
    } else if (
      drag.type === 'nestedHorizontalMullion' &&
      Number.isFinite(drag.previewPos)
    ) {
      const list = ensureNestedChildren(drag.nestedParent).horizontalMullions;
      const item = list.find(m => m.id === drag.nestedId);
      if (
        item &&
        canMoveMullionWithoutCrossing(
          list, item.id, drag.previewPos, 'horizontal', 200,
          ensureNestedChildren(drag.nestedParent).mullions,
          drag.nestedArea.h / Math.max(0.01, geom().scale)
        )
      ) {
        item.pos = drag.previewPos;
      } else {
        showMessage(
          'محدودیت فاصله رعایت نشده است؛ فاصلهٔ مولین تا مولین مجاور و فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد.',
          'error'
        );
        state.history.pop();
      }
    } else if (drag.type === 'nestedOpening' && e) {
      const children = ensureNestedChildren(drag.nestedParent);
      const item = children.openings.find(o => o.id === drag.nestedId);
      if (item && drag.nestedArea.w > 0 && drag.nestedArea.h > 0) {
        const p = point(e);
        const gp = {
          x: (p.x - drag.nestedArea.x) / drag.nestedArea.w,
          y: (p.y - drag.nestedArea.y) / drag.nestedArea.h
        };
        const cell = nestedCellAt(children, gp);
        const occupied = children.openings.some(o => o.id !== item.id &&
          o.leftId === cell.leftId && o.rightId === cell.rightId &&
          o.topId === cell.topId && o.bottomId === cell.bottomId);
        if (!occupied && canPlaceOpeningInCell(
          cell, !!item.isDoor, children.mullions, children.horizontalMullions,
          drag.nestedArea.w / Math.max(0.01, geom().scale),
          drag.nestedArea.h / Math.max(0.01, geom().scale)
        )) Object.assign(item, cell);
        else if (!occupied) state.history.pop();
      }
    } else if (drag.type === 'nestedPanel' && e) {
      const children = ensureNestedChildren(drag.nestedParent);
      const item = children.panels.find(panel => panel.id === drag.nestedId);
      if (item && drag.nestedArea.w > 0 && drag.nestedArea.h > 0) {
        const p = point(e);
        const gp = {
          x: (p.x - drag.nestedArea.x) / drag.nestedArea.w,
          y: (p.y - drag.nestedArea.y) / drag.nestedArea.h
        };
        Object.assign(item, nestedCellAt(children, gp));
      }
    }
    state.drag = null;
    canvas.style.cursor = 'default';
    state.previewMullion = null;
    draw();
  }
  function syncInputs() {
    if ($('widthInput')) $('widthInput').value = state.width;
    if ($('heightInput')) $('heightInput').value = state.height;
    if ($('countInput')) $('countInput').value = state.count;
  }
  function applyDims(w, h, c) {
    w = Number(w);
    h = Number(h);
    c = Number(c);
    if (!Number.isFinite(w) || !Number.isFinite(h) ||
      !Number.isFinite(c) || w < 200 || h < 200 || w > 6000 || h > 6000 || c < 1) {
      showMessage('عرض و ارتفاع باید بین ۲۰۰ تا ۶۰۰۰ و تعداد باید معتبر باشد.', 'error');
      return false;
    }
    saveHistory();
    state.width = w;
    state.height = h;
    state.shape = 'rectangle';
    state.count = Math.min(20, Math.floor(c));
    state.mullions = [];
    state.horizontalMullions = [];
    state.openings = [];
    state.selected = null;
    state.selectedPart = null;
    state.zoom = 1;
    state.tool = 'select';
    state.drag = null;
    canvas.style.cursor = 'default';
    renderSettings();
    syncInputs();
    draw();
    return true;
  }
  function zoom(f) {
    state.zoom = Math.max(.35, Math.min(3, state.zoom * f));
    draw();
  }
  function reset() {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    state.selected = null;
    state.selectedPart = null;
    state.tool = 'select';
    state.drag = null;
    canvas.style.cursor = 'default';
    renderSettings();
    draw();
  }
  let panStart = null;
  let pendingOpeningDrag = null;
  // در لمس موبایل، انتخاب در تماس اول انجام می‌شود؛ جابه‌جایی فقط پس از حرکت انگشت آغاز می‌شود.
  let pendingTouchDrag = null;
  let activePointers = new Map();
  let pinchStart = null;
  canvas.addEventListener('pointerdown', e => {
    activePointers.set(e.pointerId, point(e));
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      pinchStart = {
        distance: Math.hypot(
          pts[1].x - pts[0].x,
          pts[1].y - pts[0].y
        ),
        zoom: state.zoom
      };
      panStart = null;
    } else if (activePointers.size === 1 && e.button === 0) {
      const found = hit(point(e));
      panStart = found?.type === 'frame'
        ? {
          x: e.clientX,
          y: e.clientY,
          panX: state.panX,
          panY: state.panY
        }
        : null;
    }
  }, true);
  canvas.addEventListener('pointermove', e => {
    if (!activePointers.has(e.pointerId)) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) {
      clearGesture(e);
      return;
    }
    activePointers.set(e.pointerId, point(e));
    if (activePointers.size === 2 && pinchStart) {
      const pts = [...activePointers.values()];
      const distance = Math.hypot(
        pts[1].x - pts[0].x,
        pts[1].y - pts[0].y
      );
      state.zoom = Math.max(
        0.35,
        Math.min(3, pinchStart.zoom * distance / pinchStart.distance)
      );
      draw();
    } else if (activePointers.size === 1 && panStart && !state.drag &&
      (Math.abs(e.clientX - panStart.x) > 3 ||
        Math.abs(e.clientY - panStart.y) > 3)) {
      state.panX = panStart.panX + e.clientX - panStart.x;
      state.panY = panStart.panY + e.clientY - panStart.y;
      draw();
    }
  }, true);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointerup', () => { pendingTouchDrag = null; });
  canvas.addEventListener('pointercancel', () => { pendingTouchDrag = null; });
  canvas.addEventListener('pointercancel', endDrag);
  ensureShapeDialog();
  ['dimensionDialog', 'polygonDialog'].forEach(id => {
    const dialog = $(id);
    if (!dialog) return;
    dialog.addEventListener('close', () => {
      activePointers.clear();
      panStart = null;
      pinchStart = null;
      state.drag = null;
      pendingTouchDrag = null;
      state.previewMullion = null;
      draw();
    });
  });
  canvas.addEventListener('pointerup', clearGesture, true);
  canvas.addEventListener('pointercancel', clearGesture, true);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1);
  }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    const p = point(e);
    const label = [...dimensionLabels].reverse().find(d =>
      Math.abs(p.x - d.x) <= d.radius &&
      Math.abs(p.y - d.y) <= d.radius
    );
    if (label) {
      if (label.type === 'connectorWidth') return;
      let value = Number(label.value) || 0;
      if (label.type === 'width') {
        value = state.width;
      } else if (label.type === 'height') {
        value = state.height;
      }
      openDimensionEditor(label.type, label.index, value);
      return;
    }
    const found = hit(p);
    pendingOpeningDrag = (found?.type === 'openingFrame' || found?.type === 'openingGlass')
      ? { index: found.index, start: p, original: clone(state.openings[found.index]), moved: false }
      : null;
    if (copiedItem && glassAt(p)) {
      const gp = glassAt(p);
      const cell = getCellAt(gp);
      if (copiedItem.type === 'opening' &&
        state.openings.some(o => sameCell(o, cell))) {
        $('status').textContent = 'این قسمت قبلاً بازشو دارد.';
        return;
      }
      if (copiedItem.type === 'panel' && hasPanelInCell(cell)) {
        blockOccupiedCell('این قسمت قبلاً پنل دارد؛ امکان قرار دادن پنل دوم وجود ندارد.');
        return;
      }
      if (copiedItem.type === 'panel' && state.openings.some(opening => sameCell(opening, cell))) {
        blockOccupiedCell('این قسمت قبلاً فریم پنجره یا در دارد و امکان قرار دادن پنل وجود ندارد.');
        return;
      }
      if (copiedItem.type !== 'panel' && hasPanelInCell(cell)) {
        blockOccupiedCell('این قسمت پنل دارد؛ امکان قرار دادن فریم یا مولین وجود ندارد.');
        return;
      }
      saveHistory();
      if (copiedItem.type === 'panel') {
        const item = { ...cell, id: state.nextId++, orientation: copiedItem.item.orientation };
        state.panels.push(item);
        state.selected = { type: 'panel', index: state.panels.length - 1 };
        state.panelHighlight = false;
        state.selectedPart = null;
      } else if (copiedItem.type === 'opening') {
        const item = clone(copiedItem.item);
        Object.assign(item, cell);
        item.leftId = cell.leftId;
        item.rightId = cell.rightId;
        item.topId = cell.topId;
        item.bottomId = cell.bottomId;
        item.id = state.nextId++;
        if (!canPlaceOpeningInCell(cell, !!item.isDoor)) {
          state.nextId--;
          state.history.pop();
          return;
        }
        state.openings.push(item);
        state.selected = {
          type: 'opening',
          index: state.openings.length - 1
        };
      } else if (copiedItem.type === 'mullion') {
        const item = clone(copiedItem.item);
        item.id = state.nextId++;
        item.pos = Math.max(.04, Math.min(.96,
          (p.x - getInner().x) / getInner().w
        ));
        item.topId = cell.topId;
        item.bottomId = cell.bottomId;
        delete item.y1;
        delete item.y2;
        if (!canInsertMullion(state.mullions, item, 'vertical', state.horizontalMullions, state.width)) {
          state.nextId--;
          state.history.pop();
          showMessage('محدودیت فاصله: فاصلهٔ خالص مولین تا فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد؛ فاصله تا مولین مجاور نیز نباید کمتر از ۲۰۰ سانتی‌متر شود.', 'error');
          return;
        }
        state.mullions.push(item);
        state.mullions.sort((a, b) => a.pos - b.pos);
        state.selected = {
          type: 'mullion',
          index: state.mullions.findIndex(m => m.id === item.id)
        };
      } else {
        const item = clone(copiedItem.item);
        item.id = state.nextId++;
        item.pos = Math.max(.04, Math.min(.96,
          (p.y - getInner().y) / getInner().h
        ));
        item.leftId = cell.leftId;
        item.rightId = cell.rightId;
        delete item.x1;
        delete item.x2;
        if (!canInsertMullion(state.horizontalMullions, item, 'horizontal', state.mullions, state.height)) {
          state.nextId--;
          state.history.pop();
          showMessage('محدودیت فاصله: فاصلهٔ خالص مولین تا فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد؛ فاصله تا مولین مجاور نیز نباید کمتر از ۲۰۰ سانتی‌متر شود.', 'error');
          return;
        }
        state.horizontalMullions.push(item);
        state.horizontalMullions.sort((a, b) => a.pos - b.pos);
        state.selected = {
          type: 'horizontalMullion',
          index: state.horizontalMullions.findIndex(m => m.id === item.id)
        };
      }
      copiedItem = null;
      draw();
      $('status').textContent = 'کپی با موفقیت انجام شد.';
      return;
    }
    if (state.tool === 'verticalPanel' || state.tool === 'horizontalPanel') {
      const nested = nestedContextAt(p);
      if (nested) { saveHistory(); addNestedToolItem(state.tool, p, nested); state.tool = 'select'; draw(); return; }
      const gp = glassAt(p);
      if (!gp) return;
      const cell = getCellAt(gp);
      if (!cell) return;
      if (hasPanelInCell(cell)) {
        blockOccupiedCell('این قسمت قبلاً پنل دارد؛ امکان قرار دادن پنل دوم وجود ندارد.');
        return;
      }
      if (state.openings.some(opening => sameCell(opening, cell))) {
        blockOccupiedCell('این قسمت قبلاً فریم پنجره یا در دارد و امکان قرار دادن پنل وجود ندارد.');
        return;
      }
      saveHistory();
      const panel = {
        ...cell,
        id: state.nextId++,
        orientation: state.tool === 'verticalPanel' ? 'vertical' : 'horizontal',
        panelSize: 120, panelType: state.panelType, beadType: state.beadType
      };
      state.panels.push(panel);
      // پنل ساخته می‌شود؛ تنظیمات فقط پس از انتخاب خود پنل نمایش داده می‌شود.
      state.selected = null;
      state.panelNeedsClick = false;
      state.panelHighlight = false;
      state.selectedPart = null;
      renderSettings();
      state.tool = 'select';
      draw();
      return;
    }
    if (state.tool === 'mullion' || state.tool === 'fullVerticalMullion') {
      const nested = nestedContextAt(p);
      if (nested) { saveHistory(); addNestedToolItem(state.tool, p, nested); state.tool = 'select'; draw(); return; }
      const gp = glassAt(p);
      if (!gp) return;
      const cell = getCellAt(gp);
      if (hasPanelInCell(cell)) {
        blockOccupiedCell('این قسمت پنل دارد؛ امکان قرار دادن مولین وجود ندارد.');
        return;
      }
      const inner = getInner();
      const left = cell.leftId == null ? 0 : state.mullions.find(m => m.id === cell.leftId).pos;
      const right = cell.rightId == null ? 1 : state.mullions.find(m => m.id === cell.rightId).pos;
      const top = cell.topId == null ? 0 : state.horizontalMullions.find(m => m.id === cell.topId).pos;
      const bottom = cell.bottomId == null ? 1 : state.horizontalMullions.find(m => m.id === cell.bottomId).pos;
      saveHistory();
      const n = Number(state.toolCount || 1);
      const firstNewId = state.nextId;
      let lastId;
      for (let i = 1; i <= n; i++) {
        lastId = state.nextId++;
        const candidate = {
          id: lastId,
          pos: state.tool === 'fullVerticalMullion'
            ? gp.x
            : left + (right - left) * i / (n + 1),
          topId: state.tool === 'fullVerticalMullion' ? null : cell.topId,
          bottomId: state.tool === 'fullVerticalMullion' ? null : cell.bottomId,
          ...(state.tool === 'fullVerticalMullion' ? { fullSpan: true } : {})
        };
        if (!canInsertMullion(state.mullions, candidate, 'vertical', state.horizontalMullions, state.width)) {
          state.mullions = state.mullions.filter(m => m.id < firstNewId);
          state.nextId = firstNewId;
          state.history.pop();
          showMessage('محدودیت فاصله: فاصلهٔ خالص مولین تا فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد؛ فاصله تا مولین مجاور نیز نباید کمتر از ۲۰۰ سانتی‌متر شود.', 'error');
          state.tool = 'select';
          draw();
          return;
        }
        state.mullions.push(candidate);
      }
      if (state.tool === 'fullVerticalMullion') splitFullSpanMullions();
      state.mullions.sort((a, b) => a.pos - b.pos);
      state.selected = null;
      state.selectedPart = null;
      state.tool = 'select';
      canvas.style.cursor = 'default';
      draw();
      return;
    }
    if (state.tool === 'horizontalMullion' || state.tool === 'fullHorizontalMullion') {
      const nested = nestedContextAt(p);
      if (nested) { saveHistory(); addNestedToolItem(state.tool, p, nested); state.tool = 'select'; draw(); return; }
      const gp = glassAt(p);
      if (!gp) return;
      const cell = getCellAt(gp);
      if (hasPanelInCell(cell)) {
        blockOccupiedCell('این قسمت پنل دارد؛ امکان قرار دادن مولین وجود ندارد.');
        return;
      }
      const left = cell.leftId == null ? 0 : state.mullions.find(m => m.id === cell.leftId).pos;
      const right = cell.rightId == null ? 1 : state.mullions.find(m => m.id === cell.rightId).pos;
      const top = cell.topId == null ? 0 : state.horizontalMullions.find(m => m.id === cell.topId).pos;
      const bottom = cell.bottomId == null ? 1 : state.horizontalMullions.find(m => m.id === cell.bottomId).pos;
      saveHistory();
      const n = Number(state.toolCount || 1);
      const firstNewId = state.nextId;
      let lastId;
      for (let i = 1; i <= n; i++) {
        lastId = state.nextId++;
        const candidate = {
          id: lastId,
          pos: state.tool === 'fullHorizontalMullion'
            ? gp.y
            : top + (bottom - top) * i / (n + 1),
          leftId: state.tool === 'fullHorizontalMullion' ? null : cell.leftId,
          rightId: state.tool === 'fullHorizontalMullion' ? null : cell.rightId,
          ...(state.tool === 'fullHorizontalMullion' ? { fullSpan: true } : {})
        };
        if (!canInsertMullion(state.horizontalMullions, candidate, 'horizontal', state.mullions, state.height)) {
          state.horizontalMullions = state.horizontalMullions.filter(m => m.id < firstNewId);
          state.nextId = firstNewId;
          state.history.pop();
          showMessage('محدودیت فاصله: فاصلهٔ خالص مولین تا فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد؛ فاصله تا مولین مجاور نیز نباید کمتر از ۲۰۰ سانتی‌متر شود.', 'error');
          state.tool = 'select';
          draw();
          return;
        }
        state.horizontalMullions.push(candidate);
      }
      if (state.tool === 'fullHorizontalMullion') splitFullSpanMullions();
      state.horizontalMullions.sort((a, b) => a.pos - b.pos);
      state.selected = null;
      state.selectedPart = null;
      state.tool = 'select';
      canvas.style.cursor = 'default';
      draw();
      return;
    }
    if (state.tool === 'frenchWindow' || state.tool === 'frenchDoor') {
      const gp = glassAt(p);
      if (!gp) return;
      const cell = getCellAt(gp);
      if (hasPanelInCell(cell)) {
        blockOccupiedCell('این قسمت پنل دارد؛ امکان نصب فریم پنجره یا در وجود ندارد.');
        return;
      }
      if (state.openings.some(o => sameCell(o, cell))) {
        $('status').textContent = 'این قسمت قبلاً بازشو دارد.';
        return;
      }
      if (!canPlaceOpeningInCell(cell, state.tool === 'frenchDoor')) return;
      saveHistory();
      const leftPos = cell.leftId == null
        ? 0
        : state.mullions.find(m => m.id === cell.leftId).pos;
      const rightPos = cell.rightId == null
        ? 1
        : state.mullions.find(m => m.id === cell.rightId).pos;
      const id = state.nextId++;
      // مولین وسط برای تقسیم پنجره فرانسوی
      const frenchMullion = {
        id,
        pos: (leftPos + rightPos) / 2,
        topId: cell.topId,
        bottomId: cell.bottomId
      };
      if (!canInsertMullion(state.mullions, frenchMullion, 'vertical', state.horizontalMullions, state.width)) {
        state.nextId--;
        state.history.pop();
        showMessage('محدودیت فاصله: فاصلهٔ خالص مولین تا فریم اصلی باید حداقل ۲۰۰ سانتی‌متر باشد؛ فاصله تا مولین مجاور نیز نباید کمتر از ۲۰۰ سانتی‌متر شود.', 'error');
        return;
      }
      state.mullions.push(frenchMullion);
      const emptyChildren = () => ({
        mullions: [],
        horizontalMullions: [],
        openings: [],
        panels: []
      });
      const isLeftOpen = state.openDirection === 'left';
      if (state.openingType === 'simple') {
        // پنجره فرانسوی ساده
        const leftWindow = {
          ...cell,
          id: state.nextId++,
          rightId: id,
          direction: 'left',
          openingType: isLeftOpen ? 'single' : 'french-simple',
          french: true,
          isDoor: state.tool === 'frenchDoor',
          fixed: !isLeftOpen,
          children: emptyChildren()
        };
        const rightWindow = {
          ...cell,
          id: state.nextId++,
          leftId: id,
          direction: 'right',
          openingType: isLeftOpen ? 'french-simple' : 'single',
          french: true,
          isDoor: state.tool === 'frenchDoor',
          fixed: isLeftOpen,
          children: emptyChildren()
        };
        // فقط برای لنگه فرانسوی ساده، مشخصات خطوط وسط شیشه و لولا حفظ شود
        const frenchWindow = isLeftOpen ? rightWindow : leftWindow;
        // کپی مشخصات خطوط و لولا از سلول اصلی
        frenchWindow.mullions = [...(cell.mullions || [])];
        frenchWindow.horizontalMullions = [...(cell.horizontalMullions || [])];
        state.openings.push(leftWindow, rightWindow);
      } else {
        // پنجره فرانسوی دوحالته
        const leftWindow = {
          ...cell,
          id: state.nextId++,
          rightId: id,
          direction: 'left',
          openingType: 'dual',
          french: true,
          isDoor: state.tool === 'frenchDoor',
          fixed: !isLeftOpen,
          children: emptyChildren()
        };
        const rightWindow = {
          ...cell,
          id: state.nextId++,
          leftId: id,
          direction: 'right',
          openingType: 'dual',
          french: true,
          isDoor: state.tool === 'frenchDoor',
          fixed: isLeftOpen,
          children: emptyChildren()
        };
        const frenchWindow = isLeftOpen ? rightWindow : leftWindow;
        frenchWindow.mullions = [...(cell.mullions || [])];
        frenchWindow.horizontalMullions = [
          ...(cell.horizontalMullions || [])
        ];
        state.openings.push(leftWindow, rightWindow);
      }
      state.tool = 'select';
      canvas.style.cursor = 'default';
      draw();
      return;
    }
    if (state.tool === 'doorOpening') {
      const gp = glassAt(p);
      if (!gp) return;
      const cell = getCellAt(gp);
      if (hasPanelInCell(cell)) {
        blockOccupiedCell('این قسمت پنل دارد؛ امکان نصب فریم پنجره یا در وجود ندارد.');
        return;
      }
      if (state.openings.some(o => sameCell(o, cell))) {
        $('status').textContent = 'این قسمت قبلاً بازشو دارد.';
        return;
      }
      if (!canPlaceOpeningInCell(cell, true)) return;
      saveHistory();
      state.openings.push({
        ...cell,
        id: state.nextId++,
        direction: state.openDirection || 'left',
        openingType: state.openingType || 'single',
        fixed: false,
        isDoor: true,
        children: { mullions: [], horizontalMullions: [], openings: [], panels: [] }
      });
      state.selected = { type: 'opening', index: state.openings.length - 1 };
      state.tool = 'select';
      canvas.style.cursor = 'default';
      draw();
      return;
    }
    if (state.tool === 'opening') {
      const nested = nestedContextAt(p);
      if (nested) { saveHistory(); addNestedToolItem(state.tool, p, nested); state.tool = 'select'; draw(); return; }
      const gp = glassAt(p);
      if (!gp) return;
      const cell = getCellAt(gp);
      if (hasPanelInCell(cell)) {
        blockOccupiedCell('این قسمت پنل دارد؛ امکان نصب فریم پنجره یا در وجود ندارد.');
        return;
      }
      if (state.openings.some(o => sameCell(o, cell))) {
        $('status').textContent = 'این قسمت قبلاً بازشو دارد.';
        return;
      }
      if (!canPlaceOpeningInCell(cell, false)) return;
      saveHistory();
      state.openings.push({
        ...cell,
        id: state.nextId++,
        direction: state.openDirection || 'left',
        openingType: state.openingType || 'single',
        fixed: state.openDirection === 'fixed',
        children: { mullions: [], horizontalMullions: [], openings: [], panels: [] }
      });
      state.selected = { type: 'opening', index: state.openings.length - 1 };
      state.tool = 'select';
      canvas.style.cursor = 'default';
      draw();
      return;
    }
    // در موبایل ابتدا آیتم انتخاب و ثابت می‌ماند؛ با کشیدن انگشت پس از لمس، جابه‌جایی شروع می‌شود.
    if (e.pointerType === 'touch' && found && [
      'panel', 'opening', 'openingFrame', 'openingGlass',
      'mullion', 'horizontalMullion',
      'nestedMullion', 'nestedHorizontalMullion', 'nestedOpening', 'nestedPanel'
    ].includes(found.type)) {
      pendingOpeningDrag = null;
      const isOpening = ['opening', 'openingFrame', 'openingGlass'].includes(found.type);
      const selectedType = found.type === 'openingFrame' || found.type === 'openingGlass'
        ? 'opening' : found.type;
      state.selected = selectedType === 'opening'
        ? { type: 'opening', index: found.index }
        : { ...found };
      state.panelHighlight = selectedType === 'panel';
      state.panelNeedsClick = false;
      // حالت انتخاب فریم و شیشه در لمس موبایل مانند کلیک دسکتاپ حفظ می‌شود.
      // فریم بازشو باید خطوط فارسی‌بُر ۴۵ درجه و مرز آبی را نمایش دهد.
      state.selectedPart = found.type === 'openingGlass'
        ? 'glass'
        : found.type === 'openingFrame'
          ? 'openingFrame'
          : selectedType === 'mullion' || selectedType === 'horizontalMullion'
            ? selectedType
            : null;
      state.tool = 'select';
      renderSettings();
      pendingTouchDrag = {
        found: { ...found, type: selectedType },
        start: p,
        original: clone(
          selectedType === 'panel' ? state.panels[found.index] :
          selectedType === 'opening' ? state.openings[found.index] :
          selectedType === 'mullion' ? state.mullions[found.index] :
          selectedType === 'horizontalMullion' ? state.horizontalMullions[found.index] :
          selectedType === 'nestedMullion' ? found.nestedParent.children.mullions[found.index] :
          selectedType === 'nestedHorizontalMullion' ? found.nestedParent.children.horizontalMullions[found.index] :
          selectedType === 'nestedOpening' ? found.nestedParent.children.openings[found.index] :
          found.nestedParent.children.panels[found.index]
        )
      };
      draw();
      return;
    }

    if (
      found?.type === 'frame' || found?.type === 'glass' ||
      found?.type === 'openingFrame' || found?.type === 'openingGlass' ||
      found?.type === 'connection'
    ) {
      state.selectedPart = found.type === 'openingGlass' ? 'glass' : found.type;
      state.panelNeedsClick = false;
      state.selected = found.type.startsWith('opening')
        ? { type: 'opening', index: found.index }
        : null;
      state.tool = 'select';
      renderSettings();
      canvas.style.cursor = 'default';
      draw();
      return;
    }
    if (found?.type === 'panel') {
      state.selected = found;
      state.panelNeedsClick = false;
      state.panelHighlight = true;
      state.selectedPart = null;
      state.tool = 'select';
      renderSettings();
      saveHistory();
      state.drag = {
        type: 'panel', index: found.index,
        start: p, current: p,
        original: clone(state.panels[found.index])
      };
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      draw();
      return;
    }
    state.panelHighlight = false;
    state.selected = found;
    if (found?.type === 'nestedMullion' || found?.type === 'nestedHorizontalMullion' ||
      found?.type === 'nestedOpening' || found?.type === 'nestedPanel') {
      saveHistory();
      state.drag = {
        ...found,
        start: p,
        current: p,
        original: clone(
          found.type === 'nestedMullion' ? found.nestedParent.children.mullions[found.index] :
            found.type === 'nestedHorizontalMullion' ? found.nestedParent.children.horizontalMullions[found.index] :
              found.type === 'nestedOpening' ? found.nestedParent.children.openings[found.index] :
                found.nestedParent.children.panels[found.index]
        )
      };
      state.selectedPart = null;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      draw();
      return;
    }
    if (found?.type === 'mullion' || found?.type === 'horizontalMullion') {
      state.selectedPart = found.type;
      renderSettings();
      draw();
    }
    if (!found) {
      state.selectedPart = null;
      state.selected = null;
      renderSettings();
      draw();
      return;
    }
    if (found?.type === 'opening') {
      saveHistory();
      state.drag = {
        ...found, start: p, current: p,
        original: clone(state.openings[found.index])
      };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      draw();
      return;
    }
    if (found?.type === 'mullion') {
      saveHistory();
      state.drag = {
        ...found, start: p,
        original: clone(state.mullions[found.index])
      };
      state.previewMullion = p;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      draw();
      return;
    }
    if (found?.type === 'horizontalMullion') {
      saveHistory();
      state.drag = {
        ...found, start: p,
        original: clone(state.horizontalMullions[found.index])
      };
      state.previewMullion = p;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      draw();
      return;
    }
    draw();
  });
  canvas.addEventListener('pointermove', e => {
    const p = point(e);
    if (pendingTouchDrag && e.pointerType === 'touch' && !state.drag &&
      (Math.abs(p.x - pendingTouchDrag.start.x) > 7 ||
       Math.abs(p.y - pendingTouchDrag.start.y) > 7)) {
      const pending = pendingTouchDrag;
      pendingTouchDrag = null;
      saveHistory();
      state.drag = {
        ...pending.found,
        start: pending.start,
        current: p,
        original: pending.original
      };
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    }
    if (pendingOpeningDrag && !state.drag &&
      (Math.abs(p.x - pendingOpeningDrag.start.x) > 3 || Math.abs(p.y - pendingOpeningDrag.start.y) > 3)) {
      saveHistory();
      state.drag = {
        type: 'opening', index: pendingOpeningDrag.index,
        start: pendingOpeningDrag.start, current: p,
        original: pendingOpeningDrag.original
      };
      pendingOpeningDrag = null;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    }
    if (!state.drag) {
      state.previewMullion =
        (state.tool === 'mullion' || state.tool === 'horizontalMullion' ||
          state.tool === 'fullVerticalMullion' || state.tool === 'fullHorizontalMullion' ||
          state.tool === 'verticalPanel' || state.tool === 'horizontalPanel' ||
          state.tool === 'opening' || state.tool === 'doorOpening')
          ? p
          : null;
      draw();
      return;
    }
    const g = geom();
    if (state.drag.type === 'opening' || state.drag.type === 'panel') {
      state.drag.current = p;
    } else if (state.drag.type === 'mullion') {
      const item = state.mullions[state.drag.index];
      const bounds = getMullionMoveBounds(
        state.mullions, item, 'vertical', 200, state.horizontalMullions
      );
      // موقعیت ذخیره‌شده باید با مختصات بیرونی خط اندازه یکی باشد.
      const rawPos = (p.x - g.x) / Math.max(1, g.fw);
      const snappedPos = roundDimensionToFive(rawPos * state.width) / Math.max(1, state.width);
      state.drag.previewPos = Math.max(bounds.lower, Math.min(bounds.upper, snappedPos));
      state.previewMullion = p;
    } else if (state.drag.type === 'horizontalMullion') {
      const item = state.horizontalMullions[state.drag.index];
      const bounds = getMullionMoveBounds(
        state.horizontalMullions, item, 'horizontal', 200, state.mullions
      );
      // موقعیت ذخیره‌شده باید با مختصات بیرونی خط اندازه یکی باشد.
      const rawPos = (p.y - g.y) / Math.max(1, g.fh);
      const snappedPos = roundDimensionToFive(rawPos * state.height) / Math.max(1, state.height);
      state.drag.previewPos = Math.max(bounds.lower, Math.min(bounds.upper, snappedPos));
      state.previewMullion = p;
    } else if (state.drag.type === 'nestedMullion') {
      const a = state.drag.nestedArea;
      state.drag.previewPos = Math.max(.025, Math.min(.975, (p.x - a.x) / Math.max(1, a.w)));
      state.previewMullion = p;
    } else if (state.drag.type === 'nestedHorizontalMullion') {
      const a = state.drag.nestedArea;
      state.drag.previewPos = Math.max(.025, Math.min(.975, (p.y - a.y) / Math.max(1, a.h)));
      state.previewMullion = p;
    } else if (state.drag.type === 'nestedOpening' || state.drag.type === 'nestedPanel') {
      state.drag.current = p;
    }
    draw();
  });
  // ------------------------------------------------------------
  // مدیریت آیتم‌ها (نسخه سازگار با همین برنامه Canvas؛ بدون import/export)
  // ------------------------------------------------------------
  state.tempDesigns = Array.isArray(state.tempDesigns) ? state.tempDesigns : [];
  state.currentDesignID = state.currentDesignID || null;
  let nextTempDesignId = Date.now();

  function ensureLayerList() {
    let list = document.getElementById('layerlist');
    if (list) return list;
    const section = document.createElement('section');
    section.className = 'wd-section-block';
    section.innerHTML = '<div class="wd-items-stack" id="layerlist"></div>';
    // لیست در صفحه موجود نبود؛ بخش ITEMS به‌صورت امن به انتهای بدنه اضافه می‌شود.
    document.body.appendChild(section);
    list = section.querySelector('#layerlist');
    return list;
  }

  function escapeLayerText(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  // پیش‌نمایش مخصوص لیست آیتم‌ها؛ فقط محدوده خود طرح را برمی‌دارد
  // تا خطوط اندازه‌گیری بیرون طرح و پس‌زمینه بوم وارد تصویر نشوند.
  function getLayerPreviewData() {
    const g = geom();
    const dpr = window.devicePixelRatio || 1;
    let left = g.x;
    let top = g.y;
    let right = g.x + g.fw;
    let bottom = g.y + g.fh;

    if (g.side) {
      left = Math.min(left, g.side.x);
      top = Math.min(top, g.side.y);
      right = Math.max(right, g.side.x + g.side.fw);
      bottom = Math.max(bottom, g.side.y + g.side.fh);

      if (g.side.connector) {
        const c = g.side.connector;
        left = Math.min(left, c.x);
        top = Math.min(top, c.y);
        right = Math.max(right, c.x + c.w);
        bottom = Math.max(bottom, c.y + c.h);
      }
    }

    const sourceX = Math.max(0, Math.floor(left * dpr));
    const sourceY = Math.max(0, Math.floor(top * dpr));
    const sourceRight = Math.min(canvas.width, Math.ceil(right * dpr));
    const sourceBottom = Math.min(canvas.height, Math.ceil(bottom * dpr));
    const sourceW = Math.max(1, sourceRight - sourceX);
    const sourceH = Math.max(1, sourceBottom - sourceY);

    const previewCanvas = document.createElement('canvas');
    previewCanvas.width = 240;
    previewCanvas.height = 160;
    const previewCtx = previewCanvas.getContext('2d');
    const padding = 8;
    const scale = Math.min(
      (previewCanvas.width - padding * 2) / sourceW,
      (previewCanvas.height - padding * 2) / sourceH
    );
    const drawW = sourceW * scale;
    const drawH = sourceH * scale;
    const drawX = (previewCanvas.width - drawW) / 2;
    const drawY = (previewCanvas.height - drawH) / 2;

    // پس‌زمینه عمداً شفاف است؛ فقط خود فریم و اجزای داخل آن نمایش داده می‌شوند.
    previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    previewCtx.drawImage(
      canvas,
      sourceX, sourceY, sourceW, sourceH,
      drawX, drawY, drawW, drawH
    );
    return previewCanvas.toDataURL('image/png');
  }

  function updateLayerPreview() {
    const preview = getLayerPreviewData();
    document.querySelectorAll('.wd-item-card').forEach(card => {
      const thumb = card.querySelector('.svgThumb');
      if (thumb && card.id === `layer_${state.currentDesignID}`) {
        thumb.innerHTML = `<img src="${preview}" alt="پیش‌نمایش طرح" />`;
      }
    });
  }

  function saveCurrentTempDesign() {
    if (!state.currentDesignID) return;
    const current = state.tempDesigns.find(item => String(item.id) === String(state.currentDesignID));
    if (!current) return;
    current.data = snapshot();
    current.width = state.width;
    current.height = state.height;
    current.count = state.count;
    current.preview = getLayerPreviewData();
    renderTempLayerCards();
  }

  function renderTempLayerCards() {
    const list = ensureLayerList();
    list.innerHTML = state.tempDesigns.map(item => {
      const active = String(item.id) === String(state.currentDesignID);
      const title = item.name || `طراحی ${item.id}`;
      const preview = item.preview
        ? `<img src="${item.preview}" alt="پیش‌نمایش ${escapeLayerText(title)}">`
        : '';
      return `
        <div class="wd-item-card${active ? ' is-active' : ''}" id="layer_${escapeLayerText(item.id)}" data-id="${escapeLayerText(item.id)}">
          <div class="wd-item-symbol svgThumb">${preview}</div>
          <div class="wd-item-details">
            <span class="wd-item-title">${escapeLayerText(title)}</span>
            <span class="wd-item-size itemDimetions">${escapeLayerText(item.width)} × ${escapeLayerText(item.height)}
              <span class="wd-item-quantity"> | تعداد: ${escapeLayerText(item.count || 1)}</span>
            </span>
            <div class="wd-item-bottom">
              <button type="button" class="wd-item-select-btn" data-action="select" data-id="${escapeLayerText(item.id)}">${escapeLayerText(item.system || 'UPVC')}</button>
              <button type="button" class="wd-item-edit" data-action="rename" data-id="${escapeLayerText(item.id)}" title="تغییر نام" aria-label="تغییر نام">✎</button>
              <button type="button" class="wd-item-delete layerDelete" data-action="delete" data-id="${escapeLayerText(item.id)}" title="حذف" aria-label="حذف">×</button>
            </div>
          </div>
        </div>`;
    }).join('');
    updateLayerPreview();
  }

  // معادل createTempLayerCard قبلی، اما با state و Canvas همین پروژه.
  function createTempLayerCard(createNew = false) {
    if (!createNew && state.currentDesignID) {
      saveCurrentTempDesign();
      return;
    }
    const id = ++nextTempDesignId;
    const item = {
      id,
      name: `طراحی ${state.tempDesigns.length + 1}`,
      width: state.width,
      height: state.height,
      count: state.count || 1,
      system: 'UPVC',
      data: snapshot(),
      preview: getLayerPreviewData()
    };
    state.tempDesigns.unshift(item);
    state.currentDesignID = id;
    renderTempLayerCards();
  }

  function changeTempLayerById(id) {
    const item = state.tempDesigns.find(entry => String(entry.id) === String(id));
    if (!item) return;
    saveCurrentTempDesign();
    // ذخیره‌ی طرح مقصد پیش از جابه‌جایی، تا آخرین تغییرات آن حفظ شود.
    const target = state.tempDesigns.find(entry => String(entry.id) === String(id));
    if (!target || !target.data) return;
    state.currentDesignID = target.id;
    Object.assign(state, clone(target.data));
    state.drag = null;
    state.previewMullion = null;
    state.selected = null;
    state.selectedPart = null;
    state.history = [];
    state.future = [];
    renderSettings();
    syncInputs();
    draw();
    renderTempLayerCards();
    updateHistoryButtons();
  }

  ensureLayerList();
  const layerStyle = document.createElement('style');
  layerStyle.textContent = `
    #layerlist{display:flex;flex-direction:column;gap:8px}
    #layerlist .wd-item-card{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--border,#ddd);border-radius:10px;background:var(--card,#fff)}
    #layerlist .wd-item-card.is-active{border-color:var(--primary,#2878d0);box-shadow:0 0 0 1px var(--primary,#2878d0)}
    #layerlist .wd-item-symbol{width:64px;height:54px;flex:0 0 64px;display:grid;place-items:center;overflow:hidden;background:transparent;border:0;border-radius:6px}
    #layerlist .wd-item-symbol img{width:100%;height:100%;object-fit:contain;background:transparent;display:block}
    #layerlist .wd-item-symbol img{width:100%;height:100%;object-fit:contain}
    #layerlist .wd-item-details{min-width:0;flex:1;display:flex;flex-direction:column;gap:6px}
    #layerlist .wd-item-title{font-weight:700;overflow-wrap:anywhere}
    #layerlist .wd-item-size{font-size:12px;color:var(--muted,#666)}
    #layerlist .wd-item-bottom{display:flex;align-items:center;gap:6px}
    #layerlist button{cursor:pointer}
    #layerlist .wd-item-select-btn{margin-inline-end:auto}
  `;
  document.head.appendChild(layerStyle);

  ensureLayerList().addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const id = button.dataset.id;
    const action = button.dataset.action;
    if (action === 'select') {
      if (String(id) !== String(state.currentDesignID)) changeTempLayerById(id);
      return;
    }
    if (action === 'rename') {
      const item = state.tempDesigns.find(entry => String(entry.id) === String(id));
      if (!item) return;
      const name = window.prompt('نام آیتم را وارد کنید:', item.name || '');
      if (name && name.trim()) {
        item.name = name.trim();
        renderTempLayerCards();
      }
      return;
    }
    if (action === 'delete') {
      const item = state.tempDesigns.find(entry => String(entry.id) === String(id));
      if (!item || !window.confirm(`آیا از حذف «${item.name}» اطمینان دارید؟`)) return;
      const wasActive = String(id) === String(state.currentDesignID);
      state.tempDesigns = state.tempDesigns.filter(entry => String(entry.id) !== String(id));
      if (wasActive) {
        state.currentDesignID = null;
        if (state.tempDesigns.length) {
          const next = state.tempDesigns[0];
          state.currentDesignID = next.id;
          Object.assign(state, clone(next.data));
          state.drag = null;
          state.selected = null;
          state.selectedPart = null;
          state.history = [];
          state.future = [];
        } else {
          state.width = 1000; state.height = 1000; state.count = 1;
          state.mullions = []; state.horizontalMullions = [];
          state.openings = []; state.panels = []; state.sideFrames = [];
          state.selected = null; state.selectedPart = null;
          state.history = []; state.future = [];
        }
        renderSettings(); syncInputs(); draw(); updateHistoryButtons();
      }
      renderTempLayerCards();
      showMessage('آیتم با موفقیت حذف شد.', 'success');
    }
  });

  // اولین طرح فعلی نیز به‌عنوان یک آیتم در لیست ثبت می‌شود.
  if (!state.tempDesigns.length) createTempLayerCard(true);
  else {
    if (!state.currentDesignID || !state.tempDesigns.some(item => String(item.id) === String(state.currentDesignID))) {
      state.currentDesignID = state.tempDesigns[0].id;
    }
    renderTempLayerCards();
  }

  $('newBtn').addEventListener('click', () => {
    $('newWidth').value = state.width;
    $('newHeight').value = state.height;
    $('newCount').value = state.count;
    $('newWidthClearance').value = state.widthClearance ?? 0;
    $('newHeightClearance').value = state.heightClearance ?? 0;
    $('newDialog').showModal();
  });
  $('createBtn').addEventListener('click', e => {
    e.preventDefault();
    const w = Number($('newWidth').value) - Number($('newWidthClearance').value || 0);
    const h = Number($('newHeight').value) - Number($('newHeightClearance').value || 0);
    // قبل از شروع طرح تازه، آخرین وضعیت طرح فعال ذخیره می‌شود.
    saveCurrentTempDesign();
    if (applyDims(w, h, $('newCount').value)) {
      createTempLayerCard(true);
      $('newDialog').close();
    }
  });
  [1, 2, 3].forEach(n => {
    $('mullion' + n).addEventListener('click', () => {
      state.tool = 'mullion';
      state.toolCount = n;
      state.selected = null;
      state.selectedPart = null;
      canvas.style.cursor = 'crosshair';
      $('status').textContent = `مولین عمودی ${fa(n)}: روی شیشه کلیک کنید`;
      draw();
    });
    $('horizontalMullion' + n).addEventListener('click', () => {
      state.tool = 'horizontalMullion';
      state.toolCount = n;
      // حذف انتخاب قبلی و رنگ آبی
      state.selected = null;
      state.selectedPart = null;
      canvas.style.cursor = 'crosshair';
      $('status').textContent = `مولین افقی ${fa(n)}: روی شیشه کلیک کنید`;
      draw();
    });
  });
  // مولین‌های سراسری: امتداد کامل بین دو فریم اصلی
  $('fullVerticalMullion').addEventListener('click', () => {
    state.tool = 'fullVerticalMullion';
    state.toolCount = 1;
    state.selected = null;
    state.selectedPart = null;
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'مولین عمودی سراسر فریم: محل افقی مولین را روی شیشه انتخاب کنید';
    draw();
  });
  $('fullHorizontalMullion').addEventListener('click', () => {
    state.tool = 'fullHorizontalMullion';
    state.toolCount = 1;
    state.selected = null;
    state.selectedPart = null;
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'مولین افقی سراسر فریم: محل عمودی مولین را روی شیشه انتخاب کنید';
    draw();
  });
  // پنجره تک حالته
  $('leftOpenBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openingType = 'single';
    state.openDirection = 'left';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره چپ‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('rightOpenBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openingType = 'single';
    state.openDirection = 'right';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره راست‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('topOpenBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openingType = 'single';
    state.openDirection = 'top';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره بالا‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('bottomOpenBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openingType = 'single';
    state.openDirection = 'bottom';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره پایین‌بازشو: روی خانه شیشه کلیک کنید';
  });
  // پنجره دو حالته
  $('dualRightBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'left';
    state.openingType = 'dual';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره دوحالته چپ‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('dualLeftBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'right';
    state.openingType = 'dual';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره دوحالته راست‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('dualSimpleBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'fixed';
    state.openingType = 'simple';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره ساده: روی خانه شیشه کلیک کنید';
  });
  // پنجره محوری
  $('radialLeftBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'left';
    state.openingType = 'radial';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره محوری چپ‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('radialRightBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'right';
    state.openingType = 'radial';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره محوری راست‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('radialTopBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'top';
    state.openingType = 'radial';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره محوری بالا‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('radialBottomBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'bottom';
    state.openingType = 'radial';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره محوری پایین‌بازشو: روی خانه شیشه کلیک کنید';
  });
  // پنجره فولکس واگنی
  $('volkswagenRightBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'left';
    state.openingType = 'volkswagen';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره فولکس واگنی چپ‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('volkswagenLeftBtn').addEventListener('click', () => {
    state.tool = 'opening';
    state.openDirection = 'right';
    state.openingType = 'volkswagen';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'پنجره فولکس واگنی راست‌بازشو: روی خانه شیشه کلیک کنید';
  });
  // پنجره فرانسوی
  $('frenchSimpleLeftBtn').addEventListener('click', () => {
    state.tool = 'frenchWindow';
    state.openDirection = 'left';
    state.openingType = 'simple';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'درب فرانسوی تک‌حالته چپ‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('frenchSimpleRightBtn').addEventListener('click', () => {
    state.tool = 'frenchWindow';
    state.openDirection = 'right';
    state.openingType = 'simple';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'درب فرانسوی تک‌حالته راست‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('frenchDualLeftBtn').addEventListener('click', () => {
    state.tool = 'frenchWindow';
    state.openDirection = 'left';
    state.openingType = 'dual';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'درب فرانسوی دوحالته چپ‌بازشو: روی خانه شیشه کلیک کنید';
  });
  $('frenchDualRightBtn').addEventListener('click', () => {
    state.tool = 'frenchWindow';
    state.openDirection = 'right';
    state.openingType = 'dual';
    canvas.style.cursor = 'crosshair';
    $('status').textContent = 'درب فرانسوی دوحالته راست‌بازشو: روی خانه شیشه کلیک کنید';
  });
  // درب تک‌حالته و دوحالته
  function selectDoorTool(direction, openingType, label) {
    state.tool = 'doorOpening';
    state.openDirection = direction;
    state.openingType = openingType;
    state.selected = null;
    state.selectedPart = null;
    canvas.style.cursor = 'crosshair';
    $('status').textContent = `${label}: روی خانه شیشه کلیک کنید`;
  }
  $('doorSingleLeftBtn').addEventListener('click', () =>
    selectDoorTool('left', 'single', 'درب تک‌حالته چپ‌بازشو'));
  $('doorSingleRightBtn').addEventListener('click', () =>
    selectDoorTool('right', 'single', 'درب تک‌حالته راست‌بازشو'));
  $('doorDualLeftBtn').addEventListener('click', () =>
    selectDoorTool('left', 'dual', 'درب دوحالته چپ‌بازشو'));
  $('doorDualRightBtn').addEventListener('click', () =>
    selectDoorTool('right', 'dual', 'درب دوحالته راست‌بازشو'));
  // درب فرانسوی؛ دو لنگه و مولین وسط مشابه پنجره فرانسوی
  function selectFrenchDoorTool(direction, openingType, label) {
    state.tool = 'frenchDoor';
    state.openDirection = direction;
    state.openingType = openingType;
    state.selected = null;
    state.selectedPart = null;
    canvas.style.cursor = 'crosshair';
    $('status').textContent = `${label}: روی خانه شیشه کلیک کنید`;
  }
  $('frenchDoorSingleLeftBtn').addEventListener('click', () =>
    selectFrenchDoorTool('left', 'simple', 'درب فرانسوی تک‌حالته چپ‌بازشو'));
  $('frenchDoorSingleRightBtn').addEventListener('click', () =>
    selectFrenchDoorTool('right', 'simple', 'درب فرانسوی تک‌حالته راست‌بازشو'));
  $('frenchDoorDualLeftBtn').addEventListener('click', () =>
    selectFrenchDoorTool('left', 'dual', 'درب فرانسوی دوحالته چپ‌بازشو'));
  $('frenchDoorDualRightBtn').addEventListener('click', () =>
    selectFrenchDoorTool('right', 'dual', 'درب فرانسوی دوحالته راست‌بازشو'));
  $('selectBtn').addEventListener('click', () => {
    state.tool = 'select';
    canvas.style.cursor = 'default';
  });
  // حذف مولین و تمام اجزایی که به مرز آن وابسته هستند
  function removeMullionWithDependents(container, axis, id) {
    const removed = new Set([id]);
    const keys = ['mullions', 'horizontalMullions', 'openings', 'panels'];
    const bounds = ['leftId', 'rightId', 'topId', 'bottomId'];
    let changed = true;
    while (changed) {
      changed = false;
      for (const key of keys) {
        const list = container[key] || [];
        const kept = [];
        for (const item of list) {
          const dependsOnRemoved = bounds.some(
            bound => removed.has(item[bound])
          );
          const isTarget =
            key === (axis === 'vertical' ? 'mullions' : 'horizontalMullions') &&
            item.id === id;
          if (isTarget || dependsOnRemoved) {
            if (!removed.has(item.id)) {
              removed.add(item.id);
              changed = true;
            }
            if (isTarget) changed = true;
          } else {
            kept.push(item);
          }
        }
        container[key] = kept;
      }
    }
  }
  $('deleteBtn').addEventListener('click', () => {
    // حذف مولین، پنجره یا پنل داخل پنجره تو در تو
    if (
      state.selected &&
      [
        'nestedMullion',
        'nestedHorizontalMullion',
        'nestedOpening',
        'nestedPanel'
      ].includes(state.selected.type)
    ) {
      const selected = state.selected;
      const children = ensureNestedChildren(selected.nestedParent);
      saveHistory();
      if (
        selected.type === 'nestedMullion' ||
        selected.type === 'nestedHorizontalMullion'
      ) {
        const axis =
          selected.type === 'nestedMullion' ? 'vertical' : 'horizontal';
        removeMullionWithDependents(
          children,
          axis,
          selected.nestedId
        );
      } else {
        const key =
          selected.type === 'nestedOpening' ? 'openings' : 'panels';
        const at = children[key].findIndex(
          item => item.id === selected.nestedId
        );
        if (at >= 0) children[key].splice(at, 1);
      }
      state.selected = null;
      state.drag = null;
      renderSettings();
      draw();
      return;
    }
    if (!state.selected) return;
    const s = state.selected;
    // حذف پنل اصلی
    if (s.type === 'panel') {
      saveHistory();
      state.panels.splice(s.index, 1);
      state.selected = null;
      state.panelHighlight = false;
      state.panelNeedsClick = false;
      renderSettings();
      draw();
      return;
    }
    if (
      !['mullion', 'horizontalMullion', 'opening'].includes(s.type)
    ) return;
    saveHistory();
    // حذف مولین عمودی و اجزای وابسته به آن
    if (s.type === 'mullion') {
      const gone = state.mullions[s.index];
      if (gone) {
        removeMullionWithDependents(
          state,
          'vertical',
          gone.id
        );
      }
    } else if (s.type === 'horizontalMullion') {
      const gone = state.horizontalMullions[s.index];
      if (gone) {
        removeMullionWithDependents(
          state,
          'horizontal',
          gone.id
        );
      }
    } else if (s.type === 'opening') {
      state.openings.splice(s.index, 1);
    }
    state.selected = null;
    state.drag = null;
    renderSettings();
    draw();
  });
  $('reverseOpeningBtn').addEventListener('click', () => {
    const s = state.selected;
    if (!s || s.type !== 'opening') {
      $('status').textContent = 'ابتدا پنجره را انتخاب کنید.';
      return;
    }
    const opening = state.openings[s.index];
    if (!opening || opening.french) {
      $('status').textContent = 'فقط پنجره‌های معمولی قابل برعکس شدن هستند.';
      return;
    }
    saveHistory();
    const reverseDirections = {
      right: 'left',
      left: 'right',
      top: 'bottom',
      bottom: 'top'
    };
    opening.direction = reverseDirections[opening.direction] || 'right';
    draw();
    $('status').textContent = 'جهت بازشوی پنجره برعکس شد.';
  });
  let copiedItem = null;
  $('copyBtn').addEventListener('click', () => {
    const s = state.selected;
    if (!s || !['mullion', 'horizontalMullion', 'opening', 'panel'].includes(s.type)) {
      $('status').textContent = 'ابتدا مولین، پنجره یا پنل را انتخاب کنید.';
      return;
    }
    copiedItem = {
      type: s.type,
      item: clone(
        s.type === 'mullion' ? state.mullions[s.index] :
          s.type === 'horizontalMullion' ? state.horizontalMullions[s.index] :
            s.type === 'panel' ? state.panels[s.index] :
              state.openings[s.index]
      )
    };
    $('status').textContent = 'کپی شد؛ برای قرار دادن، روی قسمت خالی شیشه کلیک کنید.';
  });
  $('sortVerticalMullionsBtn').addEventListener('click', () => {
    if (!state.mullions.length) return;
    saveHistory();
    const count = state.mullions.length;
    state.mullions.sort((a, b) => a.pos - b.pos);
    state.mullions.forEach((m, i) => {
      m.pos = (i + 1) / (count + 1);
    });
    state.selected = null;
    draw();
  });
  $('sortHorizontalMullionsBtn').addEventListener('click', () => {
    if (!state.horizontalMullions.length) return;
    saveHistory();
    const count = state.horizontalMullions.length;
    state.horizontalMullions.sort((a, b) => a.pos - b.pos);
    state.horizontalMullions.forEach((m, i) => {
      m.pos = (i + 1) / (count + 1);
    });
    state.selected = null;
    draw();
  });
  ['zoomInBtn'].forEach(id =>
    $(id).addEventListener('click', () => zoom(1.15))
  );
  ['zoomOutBtn'].forEach(id =>
    $(id).addEventListener('click', () => zoom(1 / 1.15))
  );
  $('resetBtn').addEventListener('click', reset);
  $('addSideFrameBtn').addEventListener('click', () => {
    if (state.sideFrames.length) {
      $('status').textContent = 'فقط یک فریم کناری می‌توانید داشته باشید.';
      return;
    }
    $('sideFrameWidth').value = state.width;
    $('sideFrameHeight').value = state.height;
    $('sideFrameDialog').showModal();
  });
  $('cancelSideFrameBtn').addEventListener('click', () => {
    $('sideFrameDialog').close();
  });
  $('sideFrameForm').addEventListener('submit', e => {
    e.preventDefault();
    if (state.sideFrames.length) {
      $('status').textContent = 'فقط یک فریم کناری می‌توانید داشته باشید.';
      $('sideFrameDialog').close();
      return;
    }
    const width = Number($('sideFrameWidth').value);
    const height = Number($('sideFrameHeight').value);
    const direction = $('sideFrameDirection').value;
    if (![width, height].every(Number.isFinite) ||
      width < 30 || width > 6000 ||
      height < 30 || height > 6000) {
      showMessage('عرض و ارتفاع باید بین ۲۰۰ تا ۶۰۰۰ سانتی‌متر باشند.', 'error');
      return;
    }
    saveHistory();
    state.sideFrames = [{
      width,
      height,
      direction,
      connectorType: 'لوله و آپاتور',
      connectorWidth: 78,
      mullions: [],
      horizontalMullions: [],
    }];
    $('sideFrameDialog').close();
    draw();
  });
  window.addEventListener('resize', resizeCanvas);
  renderSettings();
  resizeCanvas();
  document.querySelectorAll('.tool-dialog .modal-tool:not(:disabled)').forEach(button => {
    button.addEventListener('click', () => {
      button.closest('dialog').close();
    });
  });
  const rightMenu = document.querySelector('.right-panel');
  const leftMenu = document.querySelector('.left-panel');
  const menuBackdrop = document.getElementById('mobileMenuBackdrop');
  function closeMobileMenus() {
    rightMenu.classList.remove('mobile-open');
    leftMenu.classList.remove('mobile-open');
    menuBackdrop.classList.remove('mobile-visible');
  }
  document.getElementById('openRightMenuBtn').addEventListener('click', () => {
    closeMobileMenus();
    rightMenu.classList.add('mobile-open');
    menuBackdrop.classList.add('mobile-visible');
  });
  document.getElementById('openLeftMenuBtn').addEventListener('click', () => {
    closeMobileMenus();
    leftMenu.classList.add('mobile-open');
    menuBackdrop.classList.add('mobile-visible');
  });
  menuBackdrop.addEventListener('click', closeMobileMenus);
  document.querySelectorAll('[data-modal]').forEach(button => {
    button.addEventListener('click', () => {
      const modal = document.getElementById(button.dataset.modal);
      if (modal) {
        modal.showModal();
      } else {
        showMessage('پنجره موردنظر پیدا نشد.', 'error');
      }
    });
  });
  document.querySelectorAll('[data-close]').forEach(button => {
    button.addEventListener('click', () => {
      button.closest('dialog')?.close();
      // showMessage('پنجره بسته شد.', 'info');
    });
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  });
  const messages = {
    calculationsBtn: ['بخش محاسبات به‌زودی فعال می‌شود.', 'info'],
    saveBtn: ['قابلیت ذخیره طرح هنوز پیاده‌سازی نشده است.', 'warning'],
    // settingsBtn: ['بخش تنظیمات به‌زودی فعال می‌شود.', 'info']
  };
  Object.entries(messages).forEach(([id, [message, type]]) => {
    document.getElementById(id)?.addEventListener('click', () => {
      showMessage(message, type);
    });
  });
  $('verticalPanelBtn').addEventListener('click', () => {
    state.tool = 'verticalPanel';
  });
  $('horizontalPanelBtn').addEventListener('click', () => {
    state.tool = 'horizontalPanel';
  });
  // مدیریت باز و بسته شدن مدال سه‌بعدی
  document.addEventListener('DOMContentLoaded', () => {
    const openButton = document.getElementById('view3DButton');
    const modal = document.getElementById('myModal');
    const closeButton = modal?.querySelector('.wd-3d-close-btn');
    const themeButton = document.getElementById('wd3DThemeToggle');
    const floorButton = document.getElementById('wd3DFloorToggle');
    const fullscreenButton = document.getElementById('wd3DFullscreenToggle');
    if (!openButton || !modal || !closeButton) {
      console.error('دکمه یا مدال سه‌بعدی پیدا نشد.');
      return;
    }
    function build3DSvgFromCanvasState() {
      const width = Math.max(1, Number(state.width) || 1000);
      const height = Math.max(1, Number(state.height) || 1000);
      const frame = Math.max(8, Math.min(Number(state.frame) || 60, Math.min(width, height) / 3));
      const sashFrame = Math.max(8, Math.min(Number(state.sashFrame) || 70, Math.min(width, height) / 4));
      const glassBorder = Math.max(2, Number(state.glassBorder) || 15);
      const mullionWidth = Math.max(4, Number(state.mullionWidth) || 40);
      const glassColor = state.glassColor || '#8bd9f7';
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('xmlns', NS);
      svg.setAttribute('width', String(width));
      svg.setAttribute('height', String(height));
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.setAttribute('version', '1.1');
      const addRect = (parent, id, x, y, w, h, fill) => {
        x = Number(x); y = Number(y); w = Number(w); h = Number(h);
        if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return;
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('id', id);
        path.setAttribute('d', `M ${x} ${y} h ${w} v ${h} h ${-w} Z`);
        path.setAttribute('fill', fill || '#ffffff');
        path.setAttribute('stroke', 'none');
        parent.appendChild(path);
      };
      const addFrameRing = (parent, id, x, y, w, h, t) => {
        t = Math.max(1, Math.min(t, w / 2, h / 2));
        const addMiterPiece = (points) => {
          const path = document.createElementNS(NS, 'path');
          path.setAttribute('id', id);
          path.setAttribute(
            'd',
            points.map((p, i) =>
              `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`
            ).join(' ') + ' Z'
          );
          path.setAttribute('fill', '#ffffff');
          path.setAttribute('stroke', 'none');
          parent.appendChild(path);
        };
        addMiterPiece([
          [x, y],
          [x + w, y],
          [x + w - t, y + t],
          [x + t, y + t]
        ]);
        addMiterPiece([
          [x + w, y],
          [x + w, y + h],
          [x + w - t, y + h - t],
          [x + w - t, y + t]
        ]);
        addMiterPiece([
          [x + w, y + h],
          [x, y + h],
          [x + t, y + h - t],
          [x + w - t, y + h - t]
        ]);
        addMiterPiece([
          [x, y + h],
          [x, y],
          [x + t, y + t],
          [x + t, y + h - t]
        ]);
      };
      const addMiterLines = (parent, x, y, w, h, inset, id = 'frameMiterLine', color = '#9ca3af') => {
        const thick = 1.7;
        const addLine = (x1, y1, x2, y2) => {
          const dx = x2 - x1, dy = y2 - y1;
          const len = Math.hypot(dx, dy) || 1;
          const ox = -dy / len * thick / 2, oy = dx / len * thick / 2;
          const path = document.createElementNS(NS, 'path');
          path.setAttribute('id', id);
          path.setAttribute('d', `M ${x1 + ox} ${y1 + oy} L ${x2 + ox} ${y2 + oy} L ${x2 - ox} ${y2 - oy} L ${x1 - ox} ${y1 - oy} Z`);
          path.setAttribute('fill', color);
          path.setAttribute('stroke', 'none');
          parent.appendChild(path);
        };
        addLine(x, y, x + inset, y + inset);
        addLine(x + w, y, x + w - inset, y + inset);
        addLine(x, y + h, x + inset, y + h - inset);
        addLine(x + w, y + h, x + w - inset, y + h - inset);
      };
      // فریم اصلی و چهار خط فارسی‌بُر ۴۵ درجه
      addFrameRing(svg, 'mainFrame', 0, 0, width, height, frame);
      addMiterLines(svg, 0, 0, width, height, frame, 'frameMiterLine', '#c3c9d1');
      const inner = { x: frame, y: frame, w: Math.max(1, width - 2 * frame), h: Math.max(1, height - 2 * frame) };
      const vertical = [...(state.mullions || [])].sort((a, b) => a.pos - b.pos);
      const horizontal = [...(state.horizontalMullions || [])].sort((a, b) => a.pos - b.pos);
      // شیشه فقط در محدوده واقعی مولین‌ها قطع می‌شود؛
      // مولینی که فقط در یک سمت قرار دارد، شیشه سمت دیگر را تقسیم نمی‌کند.
      const clamp01 = value => Math.max(0, Math.min(1, Number.isFinite(Number(value)) ? Number(value) : 0));
      const segmentRange = (m, axis) => {
        const isVertical = axis === 'vertical';
        const firstId = isVertical ? m.topId : m.leftId;
        const lastId = isVertical ? m.bottomId : m.rightId;
        const boundaryList = isVertical ? horizontal : vertical;
        const firstItem = firstId == null ? null : boundaryList.find(item => item.id === firstId);
        const lastItem = lastId == null ? null : boundaryList.find(item => item.id === lastId);
        const first = firstItem ? clamp01(firstItem.pos) : clamp01(m[isVertical ? 'y1' : 'x1'] ?? 0);
        const last = lastItem ? clamp01(lastItem.pos) : clamp01(m[isVertical ? 'y2' : 'x2'] ?? 1);
        const halfRatio = mullionWidth / 2 / Math.max(1, isVertical ? inner.h : inner.w);
        if (first <= last) return {
          start: first + (firstItem ? halfRatio : 0),
          end: last - (lastItem ? halfRatio : 0)
        };
        return {
          start: last + (lastItem ? halfRatio : 0),
          end: first - (firstItem ? halfRatio : 0)
        };
      };
      const openings = state.openings || [];
      const mullionAreas = [];
      const openingAreas = [];
      const xCuts = [inner.x, inner.x + inner.w];
      const yCuts = [inner.y, inner.y + inner.h];

      vertical.forEach(m => {
        const centerX = inner.x + clamp01(m.pos) * inner.w;
        const range = segmentRange(m, 'vertical');
        const area = {
          left: centerX - mullionWidth / 2,
          right: centerX + mullionWidth / 2,
          top: inner.y + range.start * inner.h,
          bottom: inner.y + range.end * inner.h
        };
        if (area.right > area.left && area.bottom > area.top) {
          mullionAreas.push(area);
          xCuts.push(area.left, area.right);
          yCuts.push(area.top, area.bottom);
        }
      });
      horizontal.forEach(m => {
        const centerY = inner.y + clamp01(m.pos) * inner.h;
        const range = segmentRange(m, 'horizontal');
        const area = {
          left: inner.x + range.start * inner.w,
          right: inner.x + range.end * inner.w,
          top: centerY - mullionWidth / 2,
          bottom: centerY + mullionWidth / 2
        };
        if (area.right > area.left && area.bottom > area.top) {
          mullionAreas.push(area);
          xCuts.push(area.left, area.right);
          yCuts.push(area.top, area.bottom);
        }
      });
      openings.forEach(o => {
        const lm = vertical.find(m => m.id === o.leftId);
        const rm = vertical.find(m => m.id === o.rightId);
        const tm = horizontal.find(m => m.id === o.topId);
        const bm = horizontal.find(m => m.id === o.bottomId);
        const area = {
          left: lm ? inner.x + clamp01(lm.pos) * inner.w : inner.x,
          right: rm ? inner.x + clamp01(rm.pos) * inner.w : inner.x + inner.w,
          top: tm ? inner.y + clamp01(tm.pos) * inner.h : inner.y,
          bottom: bm ? inner.y + clamp01(bm.pos) * inner.h : inner.y + inner.h
        };
        if (area.right > area.left && area.bottom > area.top) {
          openingAreas.push(area);
          xCuts.push(area.left, area.right);
          yCuts.push(area.top, area.bottom);
        }
      });

      const uniqueCuts = (values, min, max) => [...new Set(values
        .filter(Number.isFinite)
        .map(value => Math.max(min, Math.min(max, value)))
        .map(value => Math.round(value * 1000) / 1000))].sort((a, b) => a - b);
      const gridX = uniqueCuts(xCuts, inner.x, inner.x + inner.w);
      const gridY = uniqueCuts(yCuts, inner.y, inner.y + inner.h);
      const blockedAreas = [...mullionAreas, ...openingAreas];
      const activeRects = new Map();
      const finishedRects = [];

      // خانه‌های مجاورِ شیشه را دوباره به مستطیل‌های بزرگ‌تر ادغام می‌کنیم.
      // در نتیجه خطوط فرضی شبکه باعث خالی شدن شیشه در سمت بدون مولین نمی‌شوند.
      for (let row = 0; row < gridY.length - 1; row++) {
        const top = gridY[row];
        const bottom = gridY[row + 1];
        const runs = [];
        let runStart = null;
        for (let col = 0; col < gridX.length - 1; col++) {
          const left = gridX[col];
          const right = gridX[col + 1];
          const centerX = (left + right) / 2;
          const centerY = (top + bottom) / 2;
          const blocked = blockedAreas.some(area =>
            centerX > area.left - 0.001 && centerX < area.right + 0.001 &&
            centerY > area.top - 0.001 && centerY < area.bottom + 0.001
          );
          if (!blocked && right - left > 0.01) {
            if (runStart === null) runStart = left;
          } else if (runStart !== null) {
            runs.push([runStart, left]);
            runStart = null;
          }
        }
        if (runStart !== null) runs.push([runStart, gridX[gridX.length - 1]]);

        const currentKeys = new Set();
        runs.forEach(([left, right]) => {
          const key = `${left.toFixed(3)}:${right.toFixed(3)}`;
          currentKeys.add(key);
          const existing = activeRects.get(key);
          if (existing && Math.abs(existing.bottom - top) < 0.01) {
            existing.bottom = bottom;
          } else {
            if (existing) finishedRects.push(existing);
            activeRects.set(key, { left, right, top, bottom });
          }
        });
        for (const [key, rect] of activeRects) {
          if (!currentKeys.has(key)) {
            finishedRects.push(rect);
            activeRects.delete(key);
          }
        }
      }
      finishedRects.push(...activeRects.values());
      finishedRects.forEach(rect => {
        addRect(svg, 'flat', rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top, glassColor);
      });
      vertical.forEach(m => {
        const x = inner.x + clamp01(m.pos) * inner.w - mullionWidth / 2;
        const range = segmentRange(m, 'vertical');
        const top = inner.y + range.start * inner.h - (m.topId != null ? 0.75 : 0);
        const bottom = inner.y + range.end * inner.h + (m.bottomId != null ? 0.75 : 0);
        addRect(svg, 'vmullian', x, top, mullionWidth, Math.max(0, bottom - top), '#ffffff');
      });
      horizontal.forEach(m => {
        const y = inner.y + clamp01(m.pos) * inner.h - mullionWidth / 2;
        const range = segmentRange(m, 'horizontal');
        const left = inner.x + range.start * inner.w - (m.leftId != null ? 0.75 : 0);
        const right = inner.x + range.end * inner.w + (m.rightId != null ? 0.75 : 0);
        addRect(svg, 'vmullian', left, y, Math.max(0, right - left), mullionWidth, '#ffffff');
      });
      (state.panels || []).forEach(panel => {
        const lm = vertical.find(m => m.id === panel.leftId);
        const rm = vertical.find(m => m.id === panel.rightId);
        const tm = horizontal.find(m => m.id === panel.topId);
        const bm = horizontal.find(m => m.id === panel.bottomId);
        const x = inner.x + (lm?.pos || 0) * inner.w + (lm ? mullionWidth / 2 : 0) + glassBorder;
        const y = inner.y + (tm?.pos || 0) * inner.h + (tm ? mullionWidth / 2 : 0) + glassBorder;
        const w = inner.x + (rm?.pos ?? 1) * inner.w - (rm ? mullionWidth / 2 : 0) - glassBorder - x;
        const h = inner.y + (bm?.pos ?? 1) * inner.h - (bm ? mullionWidth / 2 : 0) - glassBorder - y;
        addRect(svg, 'panelitem', x, y, w, h, '#ffffff');
        if (w > 0 && h > 0) {
          const verticalPanel = panel.orientation === 'vertical';
          const layout = getPanelSegments(verticalPanel ? w : h, 1, panel.panelSize);
          let cursor = layout.offset;
          layout.segments.forEach(segmentLength => {
            addRect(
              svg,
              'panelmullionline',
              verticalPanel ? x + cursor : x,
              verticalPanel ? y : y + cursor,
              verticalPanel ? segmentLength : w,
              verticalPanel ? h : segmentLength,
              '#ffffff'
            );
            cursor += segmentLength;
          });
        }
      });
      (state.openings || []).forEach((o, index) => {
        const lm = vertical.find(m => m.id === o.leftId);
        const rm = vertical.find(m => m.id === o.rightId);
        const tm = horizontal.find(m => m.id === o.topId);
        const bm = horizontal.find(m => m.id === o.bottomId);
        const x = lm ? inner.x + lm.pos * inner.w + mullionWidth * 0.3 : frame * 0.98;
        const y = tm ? inner.y + tm.pos * inner.h + mullionWidth * 0.3 : frame * 0.98;
        const right = rm ? inner.x + rm.pos * inner.w - mullionWidth * 0.3 : width - frame * 0.98;
        const bottom = bm ? inner.y + bm.pos * inner.h - mullionWidth * 0.3 : height - frame * 0.98;
        const ow = Math.max(1, right - x), oh = Math.max(1, bottom - y);
        const direction = o.direction || 'left';
        const isDoor = !!o.isDoor;
        const groupId = isDoor
          ? (direction === 'right' ? 'doorSingleRightBtn' : 'doorSingleLeftBtn')
          : (direction === 'right' ? 'rightOpenBtn' : direction === 'top' ? 'topOpenBtn' : direction === 'bottom' ? 'bottomOpenBtn' : 'leftOpenBtn');
        const group = document.createElementNS(NS, 'g');
        group.setAttribute('id', groupId);
        group.setAttribute('data-opening-index', String(index));
        svg.appendChild(group);
        const inset = Math.min(sashFrame, ow * 0.22, oh * 0.22);
        const frameId = isDoor ? 'doorFrame' : 'windowFrame';
        // فریم لنگه و چهار خط فارسی‌بُر ۴۵ درجه
        addFrameRing(group, frameId, x, y, ow, oh, inset);
        addMiterLines(group, x, y, ow, oh, inset, 'frameMiterLine', '#c3c9d1');
        // شیشه بدون نوار اضافی؛ فریم اصلی لنگه حفظ می‌شود.
        addRect(
          group,
          'flat',
          x + inset,
          y + inset,
          ow - 2 * inset,
          oh - 2 * inset,
          glassColor
        );
        // دستگیره ساده و قابل مشاهده
        const handleW = Math.max(12, Math.min(24, ow * 0.035));
        const handleH = Math.max(36, Math.min(70, oh * 0.18));
        const hx = direction === 'left' ? x + ow - inset / 2 : direction === 'right' ? x + inset / 2 : x + ow / 2;
        const hy = direction === 'top' ? y + oh - inset / 2 : direction === 'bottom' ? y + inset / 2 : y + oh / 2;
        addRect(group, 'handle', hx - handleW / 2, hy - handleH / 2, handleW, handleH, '#aeb7c2');
        // هر محل لولا از دو استوانه جدا با سرهای نیم‌گرد تشکیل می‌شود؛ فاصله‌ی کمی بین آن‌ها حفظ می‌شود.
        const hingeDiameter = 18;
        if (direction === 'left' || direction === 'right') {
          const hingeY1 = y + oh * 0.14;
          const hingeY2 = y + oh * 0.86;
          const hingeX = direction === 'left' ? x - hingeDiameter : x + ow;
          const hingeLength = 42;
          const hingeGap = -10;
          const halfSpan = (hingeLength + hingeGap) / 2;

          // لولای بالایی: یک استوانه در بالا و یک استوانه در پایین با فاصله‌ی کم.
          [hingeY1 - halfSpan, hingeY1 + halfSpan].forEach((centerY) => {
            addRect(
              group,
              'hinge',
              hingeX,
              centerY - hingeLength / 2,
              hingeDiameter,
              hingeLength,
              '#aeb7c2'
            );
          });

          // لولای پایینی: همان دو استوانه‌ی جدا با فاصله‌ی کم.
          [hingeY2 - halfSpan, hingeY2 + halfSpan].forEach((centerY) => {
            addRect(
              group,
              'hinge',
              hingeX,
              centerY - hingeLength / 2,
              hingeDiameter,
              hingeLength,
              '#aeb7c2'
            );
          });
        } else {
          const hingeX1 = x + ow * 0.18;
          const hingeX2 = x + ow * 0.82;
          const hingeY = direction === 'top' ? y - hingeDiameter : y + oh;
          const hingeLength = 84;
          addRect(group, 'hinge', hingeX1 - hingeLength / 2, hingeY, hingeLength, hingeDiameter, '#aeb7c2');
          addRect(group, 'hinge', hingeX2 - hingeLength / 2, hingeY, hingeLength, hingeDiameter, '#aeb7c2');
        }
      });
      return new XMLSerializer().serializeToString(svg);
    }
    async function set3D() {
      try {
        const svgString = build3DSvgFromCanvasState();
        if (!svgString) throw new Error('ساخت SVG از طرح Canvas ناموفق بود');
        if (typeof window.init3D !== 'function' || typeof window.update3DModel !== 'function') {
          throw new Error('توابع Three.js در دسترس نیستند؛ بارگذاری lib/3d.js را بررسی کنید.');
        }
        const initialized = window.init3D('3d');
        if (!initialized) throw new Error('راه‌اندازی صحنه سه‌بعدی ناموفق بود');
        const modelId = `${state.width}x${state.height}-${state.nextId}-${(state.openings || []).length}-${(state.mullions || []).length}-${(state.horizontalMullions || []).length}`;
        const result = await window.update3DModel(svgString, modelId);
        requestAnimationFrame(() => window.resize3D?.());
        if (!result) console.error('مدل‌ساز سه‌بعدی نتوانست SVG طرح را بسازد.');
        return !!result;
      } catch (error) {
        console.error('خطا در set3D:', error);
        return false;
      }
    }
    let is3DDark = false;
    try {
      is3DDark = localStorage.getItem('3d-view-theme') === 'dark';
    } catch (error) {}

    function apply3DTheme(dark) {
      is3DDark = !!dark;
      if (themeButton) {
        const icon = themeButton.querySelector('i');
        if (icon) icon.className = is3DDark ? 'ti ti-sun' : 'ti ti-moon';
        themeButton.title = is3DDark ? 'حالت روشن' : 'حالت تاریک';
        themeButton.setAttribute('aria-label', themeButton.title);
        themeButton.setAttribute('aria-pressed', String(is3DDark));
      }
      window.set3DTheme?.(is3DDark);
    }

    apply3DTheme(is3DDark);

    themeButton?.addEventListener('click', () => {
      apply3DTheme(!is3DDark);
      try {
        localStorage.setItem('3d-view-theme', is3DDark ? 'dark' : 'light');
      } catch (error) {}
    });

    let current3DFloor = 0;
    const floorButtonLabels = [
      'کف شطرنجی اصلی',
      'کف شطرنجی دوم با سایه',
      'کف شطرنجی سوم با سایه'
    ];
    floorButton?.addEventListener('click', () => {
      current3DFloor = (current3DFloor + 1) % floorButtonLabels.length;
      window.set3DFloorStyle?.(current3DFloor);
      const label = `${floorButtonLabels[current3DFloor]} (${current3DFloor + 1} از ۳)`;
      floorButton.title = label;
      floorButton.setAttribute('aria-label', label);
    });

    function set3DFullscreen(enabled) {
      const isFullscreen = !!enabled;
      const canvas3D = document.getElementById('3d');
      const actions = modal.querySelector('.wd-3d-modal-actions');
      canvas3D?.classList.toggle('wd-3d-canvas-fullscreen', isFullscreen);
      actions?.classList.toggle('wd-3d-actions-fullscreen', isFullscreen);
      if (fullscreenButton) {
        const icon = fullscreenButton.querySelector('i');
        if (icon) icon.className = isFullscreen ? 'ti ti-minimize' : 'ti ti-maximize';
        fullscreenButton.title = isFullscreen ? 'بازگشت کانواس به مدال' : 'تمام‌صفحه کردن کانواس';
        fullscreenButton.setAttribute('aria-label', fullscreenButton.title);
        fullscreenButton.setAttribute('aria-pressed', String(isFullscreen));
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => window.resize3D?.());
      });
    }

    fullscreenButton?.addEventListener('click', () => {
      const canvas3D = document.getElementById('3d');
      set3DFullscreen(!canvas3D?.classList.contains('wd-3d-canvas-fullscreen'));
    });

    function open3DModal() {
      set3DFullscreen(false);
      modal.style.display = 'flex';
      modal.style.position = 'fixed';
      modal.style.inset = '0';
      modal.style.zIndex = '99999';
      modal.style.alignItems = 'center';
      modal.style.justifyContent = 'center';
      modal.setAttribute('aria-hidden', 'false');
      requestAnimationFrame(async () => {
        await set3D();
        apply3DTheme(is3DDark);
        if (window.resize3D) window.resize3D();
      });
    }
    function close3DModal() {
      set3DFullscreen(false);
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
    }
    openButton.addEventListener('click', open3DModal);
    closeButton.addEventListener('click', close3DModal);
    modal.addEventListener('click', event => {
      if (event.target === modal) {
        close3DModal();
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && modal.style.display !== 'none') {
        if (document.getElementById('3d')?.classList.contains('wd-3d-canvas-fullscreen')) {
          set3DFullscreen(false);
        } else {
          close3DModal();
        }
      }
    });
  });
})();