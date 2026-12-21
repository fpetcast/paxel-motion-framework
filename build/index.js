// src/utils/log.ts
const warn = (...args) => {
	console.warn(...args);
};
const error = (...args) => {
	console.error(...args);
};

// src/utils/webgl.ts
function resizeCanvasToDisplaySize(canvas) {
	const displayWidth = canvas.clientWidth;
	const displayHeight = canvas.clientHeight;
	const needResize = canvas.width !== displayWidth || canvas.height !== displayHeight;
	if (needResize) {
		canvas.width = displayWidth;
		canvas.height = displayHeight;
	}
	return needResize;
}
/**
* Matrix for ortho projection
* @param {number} left   – min X del volume di vista
* @param {number} right  – max X
* @param {number} bottom – min Y
* @param {number} top    – max Y
* @param {number} near   – near distance plane
* @param {number} far    – far distance plane
* @returns {Float32Array} matrice 4×4 (16 elementi)
*/
function createOrthoMatrix(left, right, bottom, top, near = -1, far = 1) {
	const lr = 1 / (left - right);
	const bt = 1 / (bottom - top);
	const nf = 1 / (near - far);
	return new Float32Array([
		-2 * lr,
		0,
		0,
		0,
		0,
		-2 * bt,
		0,
		0,
		0,
		0,
		2 * nf,
		0,
		(left + right) * lr,
		(top + bottom) * bt,
		(far + near) * nf,
		1
	]);
}
/**
* Convert colors to Float32Array [r, g, b, a],
* 
* @param color hex string, rgb(a) or array [r,g,b,a]
*/
function parseColorRGBA(color) {
	let r, g, b, a;
	if (typeof color === "string") {
		color = color.trim();
		const hexMatch = color.match(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
		if (hexMatch) {
			const hex = hexMatch[1];
			r = parseInt(hex.slice(0, 2), 16);
			g = parseInt(hex.slice(2, 4), 16);
			b = parseInt(hex.slice(4, 6), 16);
			a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) : 255;
		} else {
			const numMatch = color.match(/^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*(?:,\s*([\d.]+%?)\s*)?\)$/);
			if (!numMatch) {
				error(`Color format not valid: "${color}"`);
				return new Float32Array([
					1,
					1,
					1,
					1
				]);
			}
			const toVal = (v) => v.endsWith("%") ? Math.round(parseFloat(v) / 100 * 255) : Math.round(parseFloat(v));
			r = toVal(numMatch[1]);
			g = toVal(numMatch[2]);
			b = toVal(numMatch[3]);
			a = numMatch[4] !== void 0 ? toVal(numMatch[4]) : 255;
		}
	} else [r, g, b, a = 255] = color;
	return new Float32Array([
		r / 255,
		g / 255,
		b / 255,
		a / 255
	]);
}
const loadShader = (gl, source, type) => {
	const shader = gl.createShader(type);
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		const errorMsg = `An error occurred compiling the shaders: ${gl.getShaderInfoLog(shader)}`;
		gl.deleteShader(shader);
		throw new Error(errorMsg);
	}
	return shader;
};
const createGraphicProgram = (gl, params) => {
	let vertexShader = loadShader(gl, params.vertex, gl.VERTEX_SHADER);
	let fragmentShader = loadShader(gl, params.fragment, gl.FRAGMENT_SHADER);
	const shaderProgram = gl.createProgram();
	if (vertexShader) gl.attachShader(shaderProgram, vertexShader);
	if (fragmentShader) gl.attachShader(shaderProgram, fragmentShader);
	gl.linkProgram(shaderProgram);
	if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
		const errorMsg = `Unable to initialize the shader program: ${gl.getProgramInfoLog(shaderProgram)}`;
		throw new Error(errorMsg);
	}
	return shaderProgram;
};

// src/entities/particle/index.ts
var PaxelParticle = class {
	get id() {
		return this._id;
	}
	get size() {
		return {
			x: this.width,
			y: this.height
		};
	}
	get isFreezed() {
		return this._freezed;
	}
	get visible() {
		return this._visible;
	}
	get brightness() {
		return this._brightness;
	}
	get position() {
		return this._position;
	}
	get velocity() {
		return this._velocity;
	}
	constructor(data) {
		this.color = "#ffffff";
		this._freezed = false;
		this._visible = true;
		this._brightness = 1;
		this._originalBrightness = 1;
		this._velocity = {
			x: 0,
			y: 0
		};
		this._id = data.id ?? this.getUuid();
		this._position = data.position;
		this._originalPosition = data.position;
		this.width = data.width;
		this.height = data.height;
		if (data?.color) this.color = data.color;
		if (data.brightness !== void 0) {
			this.setBrightness(data.brightness);
			this._originalBrightness = this._brightness;
		}
	}
	setPosition(x, y) {
		this._position = {
			x,
			y
		};
	}
	setSize(width, height) {
		this.width = width;
		this.height = height;
	}
	getColor() {
		return this.color;
	}
	getParsedColor() {
		return parseColorRGBA(this.color);
	}
	setColor(color) {
		this.color = color;
	}
	restoreOriginalPosition() {
		this.setPosition(this._originalPosition.x, this._originalPosition.y);
		return { ...this._originalPosition };
	}
	setFreeze(freeze) {
		this._freezed = freeze;
	}
	setVisible(visible) {
		this._visible = visible;
	}
	setBrightness(value) {
		if (!Number.isFinite(value)) return;
		this._brightness = Math.min(1, Math.max(0, value));
	}
	restoreOriginalBrightness() {
		this._brightness = this._originalBrightness;
		return this._brightness;
	}
	getUuid() {
		return `${Date.now().toString(36) + Math.random().toString(36).slice(2, 7)}`;
	}
};

// src/controllers/grid-controller.ts
var GridController = class {
	get motionParticles() {
		return this.drawLayer?.particles ?? [];
	}
	get gridData() {
		return {
			width: this.width,
			height: this.height
		};
	}
	get numCells() {
		return this.width * this.height;
	}
	get size() {
		return this.width * this.cellSize;
	}
	constructor(gridOptions = {
		rows: 32,
		columns: 32,
		cellSize: 20
	}) {
		this.drawLayer = null;
		this.setGridOptions(gridOptions);
	}
	setGridOptions(gridOptions) {
		this.width = gridOptions.rows;
		this.height = gridOptions.columns;
		this.cellSize = gridOptions.cellSize;
	}
	setLayer(layer) {
		this.drawLayer = layer;
	}
	clearLayer() {
		this.drawLayer = null;
	}
	getLayer() {
		return this.drawLayer;
	}
	requireLayer() {
		if (!this.drawLayer) throw new Error("No active layer");
		return this.drawLayer;
	}
	setCellAtPosition(clientX, clinetY, color) {
		const { row, column } = this.getCellGridPosition(clientX, clinetY);
		this.setCellInGrid(row, column, color);
	}
	setCellInGrid(row, column, color) {
		this.requireLayer();
		if (this.getCellIndex(row, column) < 0) {
			this.addCell({
				row,
				column,
				color
			});
			return;
		}
		this.updateCell(row, column, { color });
	}
	removeCellAtPosition(clientX, clientY) {
		const { row, column } = this.getCellGridPosition(clientX, clientY);
		this.removeCell(row, column);
	}
	removeCell(row, column) {
		const layer = this.requireLayer();
		const cellIndex = this.getCellIndex(row, column);
		const lastIndex = layer.particles.length - 1;
		const deleteIndex = cellIndex;
		if (deleteIndex > -1) {
			layer.lookup.delete(this.posKey(row, column));
			if (cellIndex !== lastIndex) {
				const lastCell = layer.particles[lastIndex];
				layer.particles[deleteIndex] = lastCell;
				layer.lookup.set(this.posKey(Math.floor(lastCell.position.y / this.cellSize), Math.floor(lastCell.position.x / this.cellSize)), deleteIndex);
			}
			layer.particles.pop();
			return true;
		}
		return false;
	}
	addCell(params) {
		const layer = this.requireLayer();
		const x = params.column * this.cellSize;
		const y = params.row * this.cellSize;
		const particle = new PaxelParticle({
			position: {
				x,
				y
			},
			width: this.cellSize,
			height: this.cellSize,
			color: params.color
		});
		layer.particles.push(particle);
		layer.lookup.set(this.posKey(Math.floor(y / this.cellSize), Math.floor(x / this.cellSize)), layer.particles.length - 1);
		return particle;
	}
	updateCell(row, col, data) {
		const layer = this.requireLayer();
		const cellIndex = this.getCellIndex(row, col);
		const cell = layer.particles[cellIndex];
		if (!cell) {
			error("Cannot find cell at pos: row - col ", row, col);
			return;
		}
		if (cell.getColor() !== data.color) cell.setColor(data.color);
	}
	getCellIndex(row, column) {
		if (!this.drawLayer) return -1;
		const positionKey = this.posKey(row, column);
		return this.drawLayer.lookup.get(positionKey) ?? -1;
	}
	getCellGridPosition(x, y) {
		return {
			row: Math.floor(y / this.cellSize),
			column: Math.floor(x / this.cellSize)
		};
	}
	posKey(x, y) {
		return `${x},${y}`;
	}
};

// src/entities/layer/index.ts
var Layer = class {
	constructor(params) {
		this.particles = [];
		this.lookup = /* @__PURE__ */ new Map();
		this.visible = true;
		this._id = this.getUuid();
		this.name = params.name;
		this.visible = params.visible;
		this.particles = params.particles;
	}
	getUuid() {
		return `${Date.now().toString(36) + Math.random().toString(36).slice(2, 7)}`;
	}
};

// src/controllers/layers-controller.ts
var LayersController = class {
	constructor() {
		this.layers = [];
		this.lookup = /* @__PURE__ */ new Map();
		this.active = "";
	}
	list() {
		return this.layers.map((layer) => layer.name);
	}
	getAll() {
		return this.layers;
	}
	create(name) {
		if (this.layers.length === 0) this.setActive(name);
		const layer = new Layer({
			name,
			particles: [],
			visible: true
		});
		this.layers.push(layer);
		this.lookup.set(name, this.layers.length - 1);
		return layer;
	}
	drop(name) {
		const dropLayerIndex = this.lookup.get(name) ?? -1;
		if (dropLayerIndex >= 0) {
			this.layers.splice(dropLayerIndex, 1);
			this.updateIndexesLookup(dropLayerIndex);
			this.lookup.delete(name);
			if (this.active === name) this.active = this.layers[0]?.name ?? "";
			return dropLayerIndex;
		} else {
			error("Cannot find layer: ", name);
			return -1;
		}
	}
	updateIndexesLookup(fromLayerIndex) {
		this.lookup.forEach((layerIndex, layerName) => {
			if (layerIndex > fromLayerIndex) this.lookup.set(layerName, --layerIndex);
		});
	}
	changeOrder(name, toIndex) {
		const fromIndex = this.layers.findIndex((layer) => layer.name === name);
		if (fromIndex === -1) return;
		if (toIndex < 0 || toIndex >= this.layers.length) return;
		if (fromIndex === toIndex) return;
		const layer = this.layers[fromIndex];
		if (fromIndex < toIndex) for (let i = fromIndex; i < toIndex; i++) this.layers[i] = this.layers[i + 1];
		else for (let i = fromIndex; i > toIndex; i--) this.layers[i] = this.layers[i - 1];
		this.layers[toIndex] = layer;
		this.rebuildLookup();
	}
	rebuildLookup() {
		this.lookup.clear();
		this.layers.forEach((layer, index) => {
			this.lookup.set(layer.name, index);
		});
	}
	getByIndex(index) {
		return this.layers[index];
	}
	getById(_id) {
		const index = this.layers.findIndex((l) => l._id === _id);
		if (index >= 0) return this.layers[index];
	}
	getByName(name) {
		const layerIndex = this.lookup.get(name) ?? -1;
		if (layerIndex >= 0) return this.layers[layerIndex];
	}
	clearAll() {
		this.layers.forEach((layer) => {
			layer.lookup.clear();
			layer.particles = [];
		});
	}
	resizeParticles(width, height) {
		this.layers.forEach((layer) => {
			layer.particles.forEach((particle) => {
				particle.setSize(width, height);
			});
		});
	}
	clear(name) {
		const layer = this.getByName(name);
		if (layer) {
			layer.lookup.clear();
			layer.particles = [];
		} else error("Cannot clear layer: ", name);
	}
	setActive(name) {
		this.active = name;
	}
	setVisible(name, visible) {
		const layer = this.getByName(name);
		if (layer) layer.visible = visible;
	}
	getActive() {
		return this.getByName(this.active);
	}
	getParticles(filterOptions) {
		return this.layers.reduce((acc, layer) => {
			const name = layer.name;
			const notVisible = !this.isVisible(layer);
			let include = true;
			let exclude = false;
			if (filterOptions?.excludeLayers) exclude = filterOptions.excludeLayers.includes(name) ? true : false;
			if (filterOptions?.includeLayers) include = filterOptions.includeLayers.includes(name) ? true : false;
			if (notVisible || !include || exclude) return acc;
			acc = [...acc, ...layer.particles.filter((particle) => particle.visible)];
			return acc;
		}, []);
	}
	isVisible(layer) {
		return layer.visible;
	}
};

// src/mods/definition.ts
/** Erases the option type for registry storage; the typed contract is enforced here. */
function defineMod(definition) {
	return definition;
}

// src/mods/shaders/instanced.ts
const instancedVertex = `#version 300 es
  layout(location=0) in vec2 a_unit;
  layout(location=1) in vec2 a_offset;
  layout(location=2) in vec4 a_color;
  layout(location=3) in vec2 a_size;
  layout(location=4) in float a_brightness;

  uniform mat4 u_projection;
  out vec4 v_color;
  out float v_brightness;
  out vec2 v_uv;

  void main() {
    vec2 pos = a_offset + a_unit * a_size;
    gl_Position = u_projection * vec4(pos, 0.0, 1.0);
    v_color = a_color;
    v_brightness = a_brightness;
    v_uv = a_unit;
  }
`.trim();

// src/mods/plain/shaders.ts
/**
* Baseline mod shader. It preserves the pre-mod look while using the
* Phase 2 instance contract: per-particle size and brightness.
*/
const plainShader = {
	vertex: instancedVertex,
	fragment: `#version 300 es
    precision mediump float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    out vec4 outColor;

    void main() {
      outColor = v_color * v_brightness;
    }
  `.trim()
};

// src/mods/plain/index.ts
const plainMod = defineMod({
	name: "plain",
	defaultOptions: {},
	shaders: plainShader,
	normalizeOptions: () => ({}),
	uniforms: () => []
});

// src/renderer/graphics-api/instance-data.ts
/**
* Packs particles into the GPU instance contract:
* position vec2, color vec4, size vec2, brightness float.
*/
function createInstanceData(particles) {
	const count = particles.length;
	const positions = new Float32Array(count * 2);
	const colors = new Float32Array(count * 4);
	const sizes = new Float32Array(count * 2);
	const brightnesses = new Float32Array(count);
	for (let i = 0; i < count; i += 1) {
		const particle = particles[i];
		const color = particle.getParsedColor();
		positions[i * 2] = particle.position.x;
		positions[i * 2 + 1] = particle.position.y;
		colors[i * 4] = color[0];
		colors[i * 4 + 1] = color[1];
		colors[i * 4 + 2] = color[2];
		colors[i * 4 + 3] = color[3];
		sizes[i * 2] = particle.size.x;
		sizes[i * 2 + 1] = particle.size.y;
		brightnesses[i] = particle.brightness;
	}
	return {
		positions,
		colors,
		sizes,
		brightnesses
	};
}

// src/renderer/graphics-api/webgl-canvas.ts
var WebGlCanvasApi = class {
	get inited() {
		return this._inited;
	}
	constructor(canvas, options) {
		this.canvas = canvas;
		this.options = options;
		this.renderPixelProgram = null;
		this.uProjectionMatrix = null;
		this.uTime = null;
		this.uResolution = null;
		this.modUniformLocations = /* @__PURE__ */ new Map();
		this.type = "webgl";
		this._inited = false;
		this.canExport = false;
		this.backgroundColor = "";
		this.canExport = this.options.canExport;
		this.initWebGlContext();
		this.createBuffers();
		if (!this.setMod(plainMod, plainMod.normalizeOptions({}))) throw new Error("Cannot initialize the plain mod");
		this.bindBuffers();
		this._inited = true;
	}
	setMod(definition, options) {
		if (this.activeDefinition?.name === definition.name) return true;
		let program;
		try {
			program = createGraphicProgram(this.gl, definition.shaders);
		} catch (cause) {
			error("Cannot apply mod:", definition.name, cause instanceof Error ? cause.message : cause);
			return false;
		}
		const previousProgram = this.renderPixelProgram;
		const projection = this.gl.getUniformLocation(program, "u_projection");
		const time = this.gl.getUniformLocation(program, "u_time");
		const resolution = this.gl.getUniformLocation(program, "u_resolution");
		const sampleFrame = {
			timeSeconds: 0,
			resolution: {
				x: this.gl.drawingBufferWidth,
				y: this.gl.drawingBufferHeight
			}
		};
		const uniformLocations = /* @__PURE__ */ new Map();
		definition.uniforms(options, sampleFrame).forEach((uniform) => {
			const location = this.gl.getUniformLocation(program, uniform.name);
			if (location !== null) uniformLocations.set(uniform.name, location);
		});
		this.renderPixelProgram = program;
		this.uProjectionMatrix = projection;
		this.uTime = time;
		this.uResolution = resolution;
		this.modUniformLocations = uniformLocations;
		this.activeDefinition = definition;
		if (previousProgram) this.gl.deleteProgram(previousProgram);
		return true;
	}
	draw(gridOptions, cells, timeSeconds, mod) {
		const gl = this.gl;
		gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
		if (this.backgroundColor) {
			const [r, g, b, a] = parseColorRGBA(this.backgroundColor);
			gl.clearColor(r, g, b, a);
		}
		gl.clear(gl.COLOR_BUFFER_BIT);
		const { positions, colors, sizes, brightnesses } = createInstanceData(cells);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.posVBO);
		gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.colVBO);
		gl.bufferData(gl.ARRAY_BUFFER, colors, gl.DYNAMIC_DRAW);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.sizeVBO);
		gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.DYNAMIC_DRAW);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.brightnessVBO);
		gl.bufferData(gl.ARRAY_BUFFER, brightnesses, gl.DYNAMIC_DRAW);
		gl.useProgram(this.renderPixelProgram);
		const { cellSize, rows, columns } = gridOptions;
		const gridWidth = cellSize * columns;
		const gridHeight = cellSize * rows;
		const orthoMatrix = this.getOrtographicMatrix(gridWidth, gridHeight);
		if (this.uProjectionMatrix !== null) gl.uniformMatrix4fv(this.uProjectionMatrix, false, orthoMatrix);
		if (this.uTime !== null) gl.uniform1f(this.uTime, timeSeconds);
		if (this.uResolution !== null) gl.uniform2f(this.uResolution, gl.drawingBufferWidth, gl.drawingBufferHeight);
		this.applyModUniforms(mod, timeSeconds);
		this.applyRenderState(mod.definition);
		gl.bindVertexArray(this.vao);
		gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cells.length);
		gl.bindVertexArray(null);
	}
	resize() {
		resizeCanvasToDisplaySize(this.gl.canvas);
		this.gl.viewport(0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight);
	}
	applyModUniforms(mod, timeSeconds) {
		const frame = {
			timeSeconds,
			resolution: {
				x: this.gl.drawingBufferWidth,
				y: this.gl.drawingBufferHeight
			}
		};
		mod.definition.uniforms(mod.options, frame).forEach((uniform) => {
			const location = this.modUniformLocations.get(uniform.name);
			if (!location) return;
			this.applyUniform(uniform, location);
		});
	}
	applyUniform(uniform, location) {
		const gl = this.gl;
		switch (uniform.type) {
			case "1f":
				gl.uniform1f(location, uniform.value);
				break;
			case "2f":
				gl.uniform2f(location, uniform.value[0], uniform.value[1]);
				break;
			case "3f":
				gl.uniform3f(location, uniform.value[0], uniform.value[1], uniform.value[2]);
				break;
			case "4f":
				gl.uniform4f(location, uniform.value[0], uniform.value[1], uniform.value[2], uniform.value[3]);
				break;
			case "4fv": gl.uniform4fv(location, uniform.value);
		}
	}
	applyRenderState(definition) {
		if (definition.blend) {
			this.gl.enable(this.gl.BLEND);
			this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
			return;
		}
		this.gl.disable(this.gl.BLEND);
	}
	initWebGlContext() {
		this.gl = this.canvas.getContext("webgl2", {
			alpha: true,
			preserveDrawingBuffer: this.canExport
		});
		if (!this.gl) error("Cannot initialize webgl context");
		this.gl.clearColor(0, 0, 0, 0);
		this.gl.clear(this.gl.COLOR_BUFFER_BIT);
		this.resize();
	}
	getOrtographicMatrix(width, height) {
		return createOrthoMatrix(0, width, height, 0);
	}
	createBuffers() {
		this.vao = this.gl.createVertexArray();
		this.quadVBO = this.gl.createBuffer();
		this.posVBO = this.gl.createBuffer();
		this.colVBO = this.gl.createBuffer();
		this.sizeVBO = this.gl.createBuffer();
		this.brightnessVBO = this.gl.createBuffer();
	}
	bindBuffers() {
		const gl = this.gl;
		gl.bindVertexArray(this.vao);
		const quadVerts = new Float32Array([
			0,
			0,
			1,
			0,
			0,
			1,
			1,
			0,
			1,
			1,
			0,
			1
		]);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVBO);
		gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.posVBO);
		gl.enableVertexAttribArray(1);
		gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
		gl.vertexAttribDivisor(1, 1);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.colVBO);
		gl.enableVertexAttribArray(2);
		gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
		gl.vertexAttribDivisor(2, 1);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.sizeVBO);
		gl.enableVertexAttribArray(3);
		gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0);
		gl.vertexAttribDivisor(3, 1);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.brightnessVBO);
		gl.enableVertexAttribArray(4);
		gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);
		gl.vertexAttribDivisor(4, 1);
		gl.bindVertexArray(null);
	}
};

// src/systems/system.abstract.ts
var SystemAbstract = class {
	constructor() {
		this.registry = /* @__PURE__ */ new Map();
	}
	apply(layer, apply = true) {
		if (apply) this.register(layer);
		else this.unregister(layer);
	}
	toggle(layer) {
		if (this.isRegistered(layer)) this.unregister(layer);
		else this.register(layer);
	}
	register(layer) {
		if (this.isRegistered(layer)) return;
		this.registry.set(layer.name, layer);
	}
	isRegistered(layer) {
		return this.registry.get(layer.name) !== void 0;
	}
	unregister(layer) {
		return this.registry.delete(layer.name);
	}
};

// src/systems/collision-system.ts
var CollisionSystem = class extends SystemAbstract {
	constructor(_options = {}) {
		super();
		this.collisionLayers = /* @__PURE__ */ new Map();
	}
	update(_time) {}
	getLayerCollisionOptions(layer) {
		return this.collisionLayers.get(layer);
	}
	getLayerColliders(layer) {
		return this.collisionLayers.get(layer)?.colliders || [];
	}
	setLayerCollisionOptions(layer, collisionOptions) {
		const layerCollisionOptions = this.collisionLayers.get(layer);
		if (layerCollisionOptions) this.collisionLayers.set(layer, {
			...layerCollisionOptions,
			...collisionOptions
		});
		else this.collisionLayers.set(layer, collisionOptions);
	}
	isColliding(colliderA, colliderB) {
		return colliderA.position.x < colliderB.position.x + colliderB.size.x && colliderA.position.x + colliderA.size.x > colliderB.position.x && colliderA.position.y < colliderB.position.y + colliderB.size.y && colliderA.position.y + colliderA.size.y > colliderB.position.y;
	}
	isOutOfBounds(collider, canvas) {
		const outLeft = collider.position.x < 0;
		const outRight = collider.position.x >= canvas.width;
		const outTop = collider.position.y < 0;
		const outBottom = collider.position.y >= canvas.height;
		return {
			out: outLeft || outRight || outTop || outBottom,
			outLeft,
			outBottom,
			outRight,
			outTop
		};
	}
	checkParticleCollision(layer, colliderA, colliderAPosition, colliderB) {
		const layerCollisionOptions = this.getLayerCollisionOptions(layer);
		if (this.isColliding({
			position: colliderAPosition,
			size: colliderA.size
		}, {
			position: colliderB.position,
			size: colliderB.size
		}) && layerCollisionOptions) {
			this.resolveCollisionResponse(colliderA, layerCollisionOptions);
			return true;
		}
		return false;
	}
	resolveCollisionResponse(particle, layerCollisionOptions) {
		if (layerCollisionOptions?.destroyOnCollision) this.resolveCollisionByType(particle, "destroy");
		else if (layerCollisionOptions?.loopOnCollision) this.resolveCollisionByType(particle, "loop");
		else this.resolveCollisionByType(particle, "freeze");
	}
	resolveCollisionByType(particle, collisionResponse) {
		switch (collisionResponse) {
			case "destroy":
				particle.setVisible(false);
				particle.setFreeze(true);
				break;
			case "loop":
				particle.restoreOriginalPosition();
				break;
			case "freeze": particle.setFreeze(true);
		}
	}
	checkBoundsCollision(canvas, layer, particle, position) {
		const layerCollisionOptions = this.getLayerCollisionOptions(layer);
		const { outLeft, outRight, outBottom, outTop, out } = this.isOutOfBounds({
			position,
			size: particle.size
		}, canvas);
		if (out) {
			if (layerCollisionOptions?.destroyOnCollision) {
				particle.setVisible(false);
				particle.setFreeze(true);
			} else if (layerCollisionOptions?.loopOnCollision) particle.restoreOriginalPosition();
			else if (layerCollisionOptions?.stopOnBounds) {
				const canvasMeasures = this.getCanvasMeasures(canvas);
				if (outBottom) particle.setPosition(position.x, canvasMeasures.bottom - particle.size.y);
				else if (outTop) particle.setPosition(position.x, canvasMeasures.top);
				else if (outLeft) particle.setPosition(canvasMeasures.left, position.y);
				else if (outRight) particle.setPosition(canvasMeasures.right - particle.size.x, position.y);
				particle.setFreeze(true);
			}
			return true;
		}
		return false;
	}
	getCanvasMeasures(canvas) {
		return {
			top: 0,
			left: 0,
			right: canvas.width,
			bottom: canvas.height
		};
	}
};

// src/systems/force-system.ts
var ForceSystem = class extends SystemAbstract {
	constructor(_options = {}) {
		super();
		this.forces = [];
		this.forcesOnLayers = /* @__PURE__ */ new Map();
	}
	update(_time) {}
	clear() {
		this.forces = [];
		this.forcesOnLayers.clear();
	}
	addForceToLayer(layer, forceName) {
		const force = this.getForceByName(forceName);
		if (!force) return;
		const layerForces = this.getForcesOnLayer(layer);
		if (layerForces.includes(force)) return;
		this.forcesOnLayers.set(layer, [...layerForces, force]);
	}
	removeForceFromLayer(layer, forceName) {
		const nextForces = this.getForcesOnLayer(layer).filter((force) => force.name !== forceName);
		if (nextForces.length > 0) this.forcesOnLayers.set(layer, nextForces);
		else this.forcesOnLayers.delete(layer);
	}
	getForcesOnLayer(layer) {
		return this.forcesOnLayers.get(layer) || [];
	}
	getLayerForcesResult(layer) {
		return this.getForcesOnLayer(layer).reduce((result, force) => {
			result.x += force.intensity.x;
			result.y += force.intensity.y;
			return result;
		}, {
			x: 0,
			y: 0
		});
	}
	getForceByName(forceName) {
		return this.forces.find((force) => force.name === forceName);
	}
	/**
	* Registers a force, updating it in place when the name already exists.
	* Layer associations hold the force object, so replacing it would detach
	* the update from the layers that already use it.
	*/
	upsertForce(name, intensity) {
		const existing = this.getForceByName(name);
		if (existing) {
			existing.intensity = intensity;
			return;
		}
		this.forces.push({
			name,
			intensity
		});
	}
	removeForce(name) {
		const removeIndex = this.forces.findIndex((force) => force.name === name);
		if (removeIndex < 0) return -1;
		const [removed] = this.forces.splice(removeIndex, 1);
		this.forcesOnLayers.forEach((layerForces, layer) => {
			const nextForces = layerForces.filter((force) => force !== removed);
			if (nextForces.length > 0) this.forcesOnLayers.set(layer, nextForces);
			else this.forcesOnLayers.delete(layer);
		});
		return removeIndex;
	}
	applyForceToParticle(forceIntensity, particle) {
		const appliedForce = this.computeForce(particle, forceIntensity);
		return {
			x: particle.position.x + appliedForce.x,
			y: particle.position.y + appliedForce.y
		};
	}
	/**
	* Convert force from grid unit to pixels
	* @param particle 
	* @param force vector representing x and y units on grid per step 
	* @returns 
	*/
	computeForce(particle, force) {
		return {
			x: particle.size.x * force.x,
			y: particle.size.y * force.y
		};
	}
};

// src/systems/loop-system.ts
const DEFAULT_LOOP_AFTER_MS = 2e3;
var LoopSystem = class extends SystemAbstract {
	constructor(options = {}) {
		super();
		this.loopAfter = this.validDuration(options.loopAfterMs);
		this.loopTimer = this.loopAfter;
	}
	get loopAfterMs() {
		return this.loopAfter;
	}
	update(time) {
		this.loopTimer -= time;
	}
	checkLoop() {
		if (this.loopTimer > 0) return false;
		this.registry.forEach((layer) => {
			this.loop(layer);
		});
		this.resetTimer();
		return true;
	}
	/**
	* Restarts the loop countdown without touching particles.
	* Playback rewind lives in Simulation.reset().
	*/
	resetTimer() {
		this.loopTimer = this.loopAfter;
	}
	setLoopAfter(after) {
		if (this.isValidDuration(after)) this.loopAfter = after;
	}
	validDuration(value) {
		return value !== void 0 && this.isValidDuration(value) ? value : DEFAULT_LOOP_AFTER_MS;
	}
	isValidDuration(value) {
		return typeof value === "number" && Number.isFinite(value) && value > 0;
	}
	loop(layer) {
		layer.particles.forEach((particle) => {
			particle.restoreOriginalPosition();
			particle.setFreeze(false);
			particle.setVisible(true);
		});
	}
};

// src/procedures/definition.ts
const PROCEDURE_SPEEDS = [
	1,
	2,
	4
];
const PROCEDURE_UPDATES = [
	8,
	16,
	32
];
function defineProcedure(definition) {
	return definition;
}

// src/procedures/time.ts
function normalizePhase(value) {
	return (value % 1 + 1) % 1;
}

// src/mods/options.ts
function numberOption(value, fallback, min, max, name) {
	if (value === void 0) return fallback;
	if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${name} must be a finite number`);
	return Math.min(max, Math.max(min, value));
}
function integerOption(value, fallback, min, max, name) {
	return Math.round(numberOption(value, fallback, min, max, name));
}

// src/procedures/options.ts
const COLOR = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const RGB_COLOR$1 = /^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*(?:,\s*([\d.]+%?)\s*)?\)$/;
function optionsRecord(input, name) {
	if (input === void 0) return {};
	if (typeof input !== "object" || input === null || Array.isArray(input)) throw new Error(`${name} options must be an object`);
	return input;
}
function booleanOption(value, fallback, name) {
	if (value === void 0) return fallback;
	if (typeof value !== "boolean") throw new Error(`${name} must be a boolean`);
	return value;
}
function choiceOption(value, fallback, choices, name) {
	if (value === void 0) return fallback;
	if (typeof value !== "number" || !choices.includes(value)) throw new Error(`${name} must be one of ${choices.join(", ")}`);
	return value;
}
function isColor$1(value) {
	return typeof value === "string" && (COLOR.test(value.trim()) || RGB_COLOR$1.test(value.trim()));
}
function normalizeTranslateOptions(input) {
	const values = optionsRecord(input, "translate");
	return {
		x: integerOption(values.x, 0, -128, 128, "translate.x"),
		y: integerOption(values.y, 0, -128, 128, "translate.y")
	};
}
function normalizeOrderedDitherOptions(input) {
	const values = optionsRecord(input, "ordered-dither");
	const rawPalette = values.palette === void 0 ? ["#000000", "#ffffff"] : values.palette;
	if (!Array.isArray(rawPalette) || rawPalette.length < 2 || rawPalette.length > 16) throw new Error("ordered-dither.palette must contain 2 to 16 colors");
	const palette = rawPalette.map((color) => {
		if (!isColor$1(color)) throw new Error(`invalid ordered-dither palette color: ${String(color)}`);
		return color.trim();
	});
	const matrix = values.matrix ?? "bayer4";
	if (matrix !== "bayer4") throw new Error("ordered-dither.matrix must be bayer4");
	return {
		palette,
		matrix,
		strength: numberOption(values.strength, .5, 0, 1, "ordered-dither.strength"),
		contrast: numberOption(values.contrast, 0, -1, 1, "ordered-dither.contrast"),
		brightness: numberOption(values.brightness, 0, -1, 1, "ordered-dither.brightness"),
		alphaThreshold: numberOption(values.alphaThreshold, .5, 0, 1, "ordered-dither.alphaThreshold")
	};
}
function normalizeOscillateOptions(input) {
	const values = optionsRecord(input, "oscillate");
	return {
		amplitudeX: numberOption(values.amplitudeX, 0, 0, 16, "oscillate.amplitudeX"),
		amplitudeY: numberOption(values.amplitudeY, 0, 0, 16, "oscillate.amplitudeY"),
		spatialPhaseX: numberOption(values.spatialPhaseX, 0, -8, 8, "oscillate.spatialPhaseX"),
		spatialPhaseY: numberOption(values.spatialPhaseY, 0, -8, 8, "oscillate.spatialPhaseY"),
		cyclesPerLoop: choiceOption(values.cyclesPerLoop, 2, PROCEDURE_SPEEDS, "oscillate.cyclesPerLoop"),
		phase: numberOption(values.phase, 0, 0, 1, "oscillate.phase"),
		snapToGrid: booleanOption(values.snapToGrid, true, "oscillate.snapToGrid")
	};
}
function normalizeNoiseDisplaceOptions(input) {
	const values = optionsRecord(input, "noise-displace");
	return {
		amplitude: numberOption(values.amplitude, 0, 0, 16, "noise-displace.amplitude"),
		updatesPerLoop: choiceOption(values.updatesPerLoop, 16, PROCEDURE_UPDATES, "noise-displace.updatesPerLoop"),
		seed: integerOption(values.seed, 0, 0, 0xffffffff, "noise-displace.seed"),
		phase: numberOption(values.phase, 0, 0, 1, "noise-displace.phase"),
		snapToGrid: booleanOption(values.snapToGrid, true, "noise-displace.snapToGrid")
	};
}
function normalizeVisibilityPulseOptions(input) {
	const values = optionsRecord(input, "visibility-pulse");
	return {
		cyclesPerLoop: choiceOption(values.cyclesPerLoop, 2, PROCEDURE_SPEEDS, "visibility-pulse.cyclesPerLoop"),
		dutyCycle: numberOption(values.dutyCycle, .5, .05, .95, "visibility-pulse.dutyCycle"),
		phase: numberOption(values.phase, 0, 0, 1, "visibility-pulse.phase")
	};
}

// src/procedures/builtins.ts
const BAYER_4 = [
	0,
	8,
	2,
	10,
	12,
	4,
	14,
	6,
	3,
	11,
	1,
	9,
	15,
	7,
	13,
	5
];
function cloneParticle(particle, changes = {}) {
	return {
		id: changes.id ?? particle.id,
		sourceId: changes.sourceId ?? particle.sourceId,
		row: changes.row ?? particle.row,
		column: changes.column ?? particle.column,
		ordinal: changes.ordinal ?? particle.ordinal,
		position: changes.position ?? particle.position,
		size: changes.size ?? particle.size,
		color: changes.color ?? particle.color,
		brightness: changes.brightness ?? particle.brightness,
		visible: changes.visible ?? particle.visible
	};
}
function moveParticle(particle, dx, dy, cellSize) {
	const size = Math.max(1, cellSize);
	const x = particle.position.x + dx;
	const y = particle.position.y + dy;
	return cloneParticle(particle, {
		position: {
			x,
			y
		},
		row: Math.floor(y / size),
		column: Math.floor(x / size)
	});
}
function clamp01(value) {
	return Math.min(1, Math.max(0, value));
}
function parseColor(value) {
	const color = value.trim();
	const hex = color.match(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
	if (hex) {
		const raw = hex[1];
		return [
			parseInt(raw.slice(0, 2), 16) / 255,
			parseInt(raw.slice(2, 4), 16) / 255,
			parseInt(raw.slice(4, 6), 16) / 255,
			raw.length === 8 ? parseInt(raw.slice(6, 8), 16) / 255 : 1
		];
	}
	const rgb = color.match(/^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*(?:,\s*([\d.]+%?)\s*)?\)$/);
	if (!rgb) return [
		1,
		1,
		1,
		1
	];
	const channel = (raw) => {
		if (!raw) return 1;
		if (raw.endsWith("%")) return clamp01(parseFloat(raw) / 100);
		return clamp01(parseFloat(raw) / 255);
	};
	return [
		channel(rgb[1]),
		channel(rgb[2]),
		channel(rgb[3]),
		channel(rgb[4])
	];
}
function hashString$1(value) {
	let hash = 0x811c9dc5;
	for (let index = 0; index < value.length; index += 1) {
		hash ^= value.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}
function mixHash(seed, value, axis) {
	let hash = seed ^ Math.imul(value + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(axis + 1, 0xc2b2ae35);
	hash ^= hash >>> 16;
	hash = Math.imul(hash, 0x7feb352d);
	hash ^= hash >>> 15;
	hash = Math.imul(hash, 0x846ca68b);
	hash ^= hash >>> 16;
	return hash >>> 0;
}
function unitFromHash(hash) {
	return hash / 4294967296;
}
const BUILTIN_DEFINITIONS = [
	defineProcedure({
		name: "translate",
		timeDependent: false,
		normalizeOptions: normalizeTranslateOptions,
		evaluate(input, options, context) {
			const cellSize = context.grid.cellSize;
			const dx = options.x * cellSize;
			const dy = options.y * cellSize;
			if (dx === 0 && dy === 0) return input;
			return input.map((particle) => moveParticle(particle, dx, dy, cellSize));
		}
	}),
	defineProcedure({
		name: "ordered-dither",
		timeDependent: false,
		normalizeOptions: normalizeOrderedDitherOptions,
		evaluate(input, options) {
			const palette = options.palette.map((value) => ({
				value,
				rgba: parseColor(value)
			}));
			return input.map((particle) => {
				if (!particle.visible) return cloneParticle(particle);
				const sourceRgba = parseColor(particle.color);
				if (sourceRgba[3] <= 0 || sourceRgba[3] < options.alphaThreshold) return cloneParticle(particle, { visible: false });
				const adjusted = sourceRgba.map((channel, index) => index < 3 ? clamp01((channel - .5) * (1 + options.contrast) + .5 + options.brightness) : channel);
				const matrixColumn = (particle.column % 4 + 4) % 4;
				const matrixRow = (particle.row % 4 + 4) % 4;
				const offset = ((BAYER_4[matrixRow * 4 + matrixColumn] + .5) / 16 - .5) * options.strength;
				const target = adjusted.map((channel, index) => index < 3 ? clamp01(channel + offset) : channel);
				let best = palette[0];
				let bestDistance = Number.POSITIVE_INFINITY;
				for (const candidate of palette) {
					const delta0 = target[0] - candidate.rgba[0];
					const delta1 = target[1] - candidate.rgba[1];
					const delta2 = target[2] - candidate.rgba[2];
					const distance = delta0 * delta0 + delta1 * delta1 + delta2 * delta2;
					if (distance < bestDistance) {
						bestDistance = distance;
						best = candidate;
					}
				}
				return cloneParticle(particle, { color: best.value });
			});
		}
	}),
	defineProcedure({
		name: "oscillate",
		timeDependent: true,
		normalizeOptions: normalizeOscillateOptions,
		evaluate(input, options, context) {
			if (options.amplitudeX === 0 && options.amplitudeY === 0) return input;
			const cellSize = context.grid.cellSize;
			const phase = normalizePhase(context.time.loopPhase + options.phase);
			return input.map((particle) => {
				const angle = 2 * Math.PI * (options.cyclesPerLoop * phase + options.spatialPhaseX * particle.column + options.spatialPhaseY * particle.row);
				const rawX = options.amplitudeX * Math.sin(angle) * cellSize;
				const rawY = options.amplitudeY * Math.sin(angle) * cellSize;
				return moveParticle(particle, options.snapToGrid ? Math.round(rawX / cellSize) * cellSize : rawX, options.snapToGrid ? Math.round(rawY / cellSize) * cellSize : rawY, cellSize);
			});
		}
	}),
	defineProcedure({
		name: "noise-displace",
		timeDependent: true,
		normalizeOptions: normalizeNoiseDisplaceOptions,
		evaluate(input, options, context) {
			if (options.amplitude === 0) return input;
			const cellSize = context.grid.cellSize;
			const phase = normalizePhase(context.time.loopPhase + options.phase);
			const step = Math.min(options.updatesPerLoop - 1, Math.floor(phase * options.updatesPerLoop));
			return input.map((particle) => {
				const identity = mixHash(hashString$1(particle.sourceId), particle.ordinal, step);
				const xNoise = unitFromHash(mixHash(identity, options.seed, 0)) * 2 - 1;
				const yNoise = unitFromHash(mixHash(identity, options.seed, 1)) * 2 - 1;
				const rawX = xNoise * options.amplitude * cellSize;
				const rawY = yNoise * options.amplitude * cellSize;
				return moveParticle(particle, options.snapToGrid ? Math.round(rawX / cellSize) * cellSize : rawX, options.snapToGrid ? Math.round(rawY / cellSize) * cellSize : rawY, cellSize);
			});
		}
	}),
	defineProcedure({
		name: "visibility-pulse",
		timeDependent: true,
		normalizeOptions: normalizeVisibilityPulseOptions,
		evaluate(input, options, context) {
			const local = normalizePhase((context.time.loopPhase + options.phase) * options.cyclesPerLoop);
			return input.map((particle) => cloneParticle(particle, { visible: particle.visible && local < options.dutyCycle }));
		}
	})
];
const BUILTIN_PROCEDURES = BUILTIN_DEFINITIONS;

// src/procedures/registry.ts
const MAX_CHAIN_LENGTH = 4;
var ProcedureRegistry = class {
	constructor(definitions = BUILTIN_PROCEDURES) {
		this.definitions = /* @__PURE__ */ new Map();
		definitions.forEach((definition) => {
			this.definitions.set(definition.name, definition);
		});
	}
	get(name) {
		return this.definitions.get(name);
	}
	normalizeChain(input) {
		if (!Array.isArray(input)) throw new Error("procedure chain must be an array");
		if (input.length > 4) throw new Error(`procedure chain cannot exceed ${4} stages`);
		return input.map((raw, index) => this.normalizeStage(raw, index));
	}
	normalizeStage(raw, index) {
		if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error(`procedure stage ${index} must be an object`);
		const entry = raw;
		const name = entry.name;
		if (typeof name !== "string") throw new Error(`procedure stage ${index}.name must be a string`);
		const definition = this.definitions.get(name);
		if (!definition) throw new Error(`unknown procedure: ${name}`);
		const options = definition.normalizeOptions(optionsRecord(entry.options, `procedure ${name}`));
		return {
			spec: {
				name: definition.name,
				options
			},
			definition,
			options
		};
	}
};

// src/procedures/runtime.ts
const DEFAULT_LOOP_SECONDS = 2;
function hashString(hash, value) {
	let next = hash;
	for (let index = 0; index < value.length; index += 1) {
		next ^= value.charCodeAt(index);
		next = Math.imul(next, 16777619);
	}
	return next >>> 0;
}
function mixNumber(hash, value) {
	const quantized = Math.round(value * 1e5);
	let next = hash ^ Math.imul(quantized, 0x9e3779b1);
	next ^= next >>> 16;
	next = Math.imul(next, 0x7feb352d);
	next ^= next >>> 15;
	return next >>> 0;
}
function signatureOf(particles) {
	let first = 0x811c9dc5;
	let second = 0x9e3779b9;
	first = mixNumber(first, particles.length);
	second = mixNumber(second, particles.length);
	for (const particle of particles) {
		first = hashString(first, particle.id);
		second = hashString(second, particle.sourceId);
		first = mixNumber(first, particle.row);
		second = mixNumber(second, particle.column);
		first = mixNumber(first, particle.ordinal);
		second = mixNumber(second, particle.position.x);
		first = mixNumber(first, particle.position.y);
		second = mixNumber(second, particle.size.x);
		first = mixNumber(first, particle.size.y);
		second = hashString(second, particle.color);
		first = mixNumber(first, particle.brightness);
		second = mixNumber(second, particle.visible ? 1 : 0);
	}
	return `${particles.length}:${first}:${second}`;
}
function toProcedureParticles(particles, cellSize) {
	const size = Math.max(1, cellSize);
	return particles.map((particle, ordinal) => ({
		id: particle.id,
		sourceId: particle.id,
		row: Math.floor(particle.position.y / size),
		column: Math.floor(particle.position.x / size),
		ordinal,
		position: {
			x: particle.position.x,
			y: particle.position.y
		},
		size: {
			x: particle.size.x,
			y: particle.size.y
		},
		color: particle.getColor(),
		brightness: particle.brightness,
		visible: particle.visible
	}));
}
function toDerivedParticles(particles) {
	return particles.map((particle) => {
		const derived = new PaxelParticle({
			id: particle.id,
			position: {
				x: particle.position.x,
				y: particle.position.y
			},
			width: particle.size.x,
			height: particle.size.y,
			color: particle.color,
			brightness: particle.brightness
		});
		if (!particle.visible) derived.setVisible(false);
		return derived;
	});
}
var ParticleProcedureRuntime = class {
	constructor(source, grid, initialLoopDurationSeconds = DEFAULT_LOOP_SECONDS) {
		this.source = source;
		this.grid = grid;
		this.registry = new ProcedureRegistry();
		this.states = /* @__PURE__ */ new Map();
		this.proxies = /* @__PURE__ */ new Map();
		this.orderedProxies = [];
		const loopDurationSeconds = Number.isFinite(initialLoopDurationSeconds) && initialLoopDurationSeconds > 0 ? initialLoopDurationSeconds : DEFAULT_LOOP_SECONDS;
		this.time = {
			timeSeconds: 0,
			frameIndex: 0,
			loopDurationSeconds,
			loopTimeSeconds: 0,
			loopPhase: 0
		};
	}
	hasChains() {
		return this.states.size > 0;
	}
	setGrid(grid) {
		this.grid = { ...grid };
		this.clearCaches();
	}
	setLoopDuration(seconds) {
		const loopDurationSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_LOOP_SECONDS;
		this.time = {
			...this.time,
			loopDurationSeconds,
			loopTimeSeconds: this.loopTime(this.time.timeSeconds, loopDurationSeconds),
			loopPhase: normalizePhase(this.time.timeSeconds / loopDurationSeconds)
		};
		this.clearCaches();
	}
	setTime(timeSeconds, frameIndex) {
		const loopDurationSeconds = this.time.loopDurationSeconds;
		const loopTimeSeconds = this.loopTime(timeSeconds, loopDurationSeconds);
		this.time = {
			timeSeconds,
			frameIndex,
			loopDurationSeconds,
			loopTimeSeconds,
			loopPhase: normalizePhase(loopTimeSeconds / loopDurationSeconds)
		};
	}
	setLayerProcedures(layerName, specs) {
		try {
			const chain = this.registry.normalizeChain(specs);
			if (chain.length === 0) {
				this.states.delete(layerName);
				return true;
			}
			this.states.set(layerName, {
				chain,
				caches: chain.map(() => void 0)
			});
			return true;
		} catch (cause) {
			error("Cannot apply procedures:", layerName, cause instanceof Error ? cause.message : cause);
			return false;
		}
	}
	forgetLayer(layerName) {
		this.states.delete(layerName);
		this.proxies.forEach((_proxy, source) => {
			if (source.name === layerName) this.proxies.delete(source);
		});
	}
	reset() {
		this.clearCaches();
		this.setTime(0, 0);
	}
	sync() {
		this.updateProxies();
	}
	getLayersView() {
		return {
			getAll: () => this.orderedProxies,
			getParticles: (filterOptions) => this.collectVisibleParticles(filterOptions)
		};
	}
	getRenderParticles() {
		this.updateProxies();
		return this.collectVisibleParticles();
	}
	clearCaches() {
		this.states.forEach((state) => {
			state.caches.fill(void 0);
		});
	}
	loopTime(timeSeconds, loopDurationSeconds) {
		return (timeSeconds % loopDurationSeconds + loopDurationSeconds) % loopDurationSeconds;
	}
	updateProxies() {
		const seen = /* @__PURE__ */ new Set();
		const ordered = [];
		this.source.getAll().forEach((layer) => {
			seen.add(layer);
			let proxy = this.proxies.get(layer);
			if (!proxy) {
				proxy = new Layer({
					name: layer.name,
					particles: [],
					visible: layer.visible
				});
				this.proxies.set(layer, proxy);
			}
			proxy._id = layer._id;
			proxy.name = layer.name;
			proxy.visible = layer.visible;
			const state = this.states.get(layer.name);
			if (!state) proxy.particles = layer.particles;
			else if (!layer.visible) proxy.particles = [];
			else proxy.particles = this.evaluateLayer(layer, state);
			ordered.push(proxy);
		});
		this.proxies.forEach((_proxy, source) => {
			if (!seen.has(source)) this.proxies.delete(source);
		});
		this.orderedProxies = ordered;
	}
	evaluateLayer(layer, state) {
		const context = {
			grid: this.grid,
			time: this.time
		};
		let input = toProcedureParticles(layer.particles, this.grid.cellSize);
		state.chain.forEach((stage, index) => {
			const timeKey = stage.definition.timeDependent ? `|${this.time.frameIndex}|${this.time.timeSeconds}` : "";
			const key = `${signatureOf(input)}${timeKey}`;
			const cached = state.caches[index];
			if (cached?.key === key) {
				input = cached.output;
				return;
			}
			const output = stage.definition.evaluate(input, stage.options, context);
			state.caches[index] = {
				key,
				output
			};
			input = output;
		});
		return toDerivedParticles(input);
	}
	collectVisibleParticles(filter) {
		const result = [];
		for (const layer of this.orderedProxies) {
			if (!layer.visible) continue;
			const included = filter?.includeLayers ? filter.includeLayers.includes(layer.name) : true;
			const excluded = filter?.excludeLayers?.includes(layer.name) ?? false;
			if (!included || excluded) continue;
			for (const particle of layer.particles) if (particle.visible) result.push(particle);
		}
		return result;
	}
};

// src/simulation/simulation.ts
const MAX_DELTA_MS = 200;
const MAX_ACCUMULATED_MS = 250;
const DEFAULT_TARGET_FPS = 15;
const DEFAULT_MAX_FPS = 60;
/**
* Advances time: fixed-step loop, one instance-owned set of systems and the
* per-step physics over particles. Drawing is delegated to the context through
* the onFrame invalidation hook; the simulation never imports the renderer.
*/
var Simulation = class {
	get isRunning() {
		return this.running;
	}
	/** Active playback seconds since the last reset; drives u_time. */
	get playbackTimeSeconds() {
		return this.elapsedMs / 1e3;
	}
	/** Render-only particles produced by the active mod companion. */
	get modRenderParticles() {
		if (this.modCompanion) this.procedureRuntime.sync();
		return this.modCompanion?.getRenderParticles() ?? [];
	}
	get frameDuration() {
		return 1e3 / this.targetFPS;
	}
	constructor(context, config = {}) {
		this.context = context;
		this.lastTime = 0;
		this.accumulator = 0;
		this.elapsedMs = 0;
		this.loopFrameId = null;
		this.running = false;
		this.modCompanion = null;
		this.stepCount = 0;
		this.manualFrameSet = false;
		this.manualFrame = 0;
		this.targetFPS = this.validFPS(config.targetFPS, DEFAULT_TARGET_FPS);
		this.maxFPS = this.validFPS(config.maxFPS, DEFAULT_MAX_FPS);
		this.loopSystem = new LoopSystem(config.loop);
		this.forceSystem = new ForceSystem(config.force);
		this.collisionSystem = new CollisionSystem(config.collision);
		const grid = context.grid ?? {
			rows: 32,
			columns: 32,
			cellSize: Math.max(1, Math.floor(context.canvas.width / 32))
		};
		this.procedureRuntime = new ParticleProcedureRuntime(context.layers, grid, this.loopSystem.loopAfterMs / 1e3);
	}
	setGridOptions(grid) {
		this.procedureRuntime.setGrid(grid);
	}
	setLoopDuration(seconds) {
		const loopMs = seconds * 1e3;
		if (typeof seconds !== "number" || !Number.isFinite(seconds) || !Number.isFinite(loopMs) || seconds <= 0) {
			warn("Loop duration must be a finite positive number");
			return false;
		}
		this.loopSystem.setLoopAfter(loopMs);
		this.procedureRuntime.setLoopDuration(seconds);
		return true;
	}
	setLayerProcedures(layer, chain) {
		return this.procedureRuntime.setLayerProcedures(layer.name, chain);
	}
	getRenderParticles() {
		if (!this.procedureRuntime.hasChains()) return this.context.layers.getParticles();
		return this.procedureRuntime.getRenderParticles();
	}
	renderFrame(frameIndex) {
		if (this.running || !Number.isInteger(frameIndex) || frameIndex < 0) return false;
		if (!this.manualFrameSet || frameIndex < this.manualFrame) {
			this.resetState(false);
			this.manualFrameSet = true;
			this.manualFrame = 0;
		}
		if (frameIndex === 0) {
			this.procedureRuntime.setTime(0, 0);
			if (this.procedureRuntime.hasChains()) this.procedureRuntime.sync();
			this.context.onFrame();
			return true;
		}
		while (this.manualFrame < frameIndex) {
			this.elapsedMs += this.frameDuration;
			this.stepCount += 1;
			this.manualFrame += 1;
			this.step(this.frameDuration);
		}
		this.context.onFrame();
		return true;
	}
	start() {
		if (this.running) return;
		this.running = true;
		this.lastTime = performance.now();
		this.accumulator = 0;
		this.manualFrameSet = false;
		this.loop();
	}
	stop() {
		if (!this.running) return;
		this.running = false;
		if (this.loopFrameId !== null) {
			cancelAnimationFrame(this.loopFrameId);
			this.loopFrameId = null;
		}
	}
	/**
	* Rewinds playback: every particle on every layer returns to its origin and
	* becomes visible and unfrozen, regardless of current visibility.
	*/
	reset() {
		this.resetState(true);
	}
	resetState(notify) {
		this.loopSystem.resetTimer();
		this.context.layers.getAll().forEach((layer) => {
			layer.particles.forEach((particle) => {
				particle.restoreOriginalPosition();
				particle.restoreOriginalBrightness();
				particle.setFreeze(false);
				particle.setVisible(true);
			});
		});
		this.accumulator = 0;
		this.elapsedMs = 0;
		this.stepCount = 0;
		this.manualFrameSet = false;
		this.manualFrame = 0;
		this.procedureRuntime.reset();
		this.modCompanion?.reset(this.context.layers);
		if (notify) this.context.onFrame();
	}
	setFPS(fps) {
		if (!this.isValidFPS(fps)) {
			warn("FPS must be a finite positive number");
			return;
		}
		if (fps > this.maxFPS) {
			warn("The max fps limit is set to", this.maxFPS);
			return;
		}
		this.targetFPS = fps;
	}
	validFPS(value, fallback) {
		return value !== void 0 && this.isValidFPS(value) ? value : fallback;
	}
	isValidFPS(value) {
		return typeof value === "number" && Number.isFinite(value) && value > 0;
	}
	/** Drops a layer from every system, so a removed layer is no longer simulated. */
	forgetLayer(layer) {
		this.loopSystem.unregister(layer);
		this.forceSystem.unregister(layer);
		this.collisionSystem.unregister(layer);
		this.procedureRuntime.forgetLayer(layer.name);
		this.modCompanion?.forgetLayer(layer);
	}
	/** Installs the active mod companion, deactivating the previous one. */
	setModCompanion(companion) {
		if (this.modCompanion === companion) return;
		this.modCompanion?.deactivate(this.context.layers);
		this.modCompanion = companion;
	}
	configureModCompanion(options) {
		this.modCompanion?.configure(options);
	}
	loop(now) {
		if (!this.running) return;
		const currentTime = now ?? performance.now();
		const dt = Math.min(currentTime - this.lastTime, MAX_DELTA_MS);
		this.lastTime = currentTime;
		this.accumulator = Math.min(this.accumulator + dt, MAX_ACCUMULATED_MS);
		while (this.accumulator >= this.frameDuration) {
			this.elapsedMs += this.frameDuration;
			this.stepCount += 1;
			this.step(this.frameDuration);
			this.accumulator -= this.frameDuration;
		}
		this.context.onFrame();
		if (this.running) this.loopFrameId = requestAnimationFrame(this.loop.bind(this));
	}
	/** One fixed tick: exactly one frame duration of simulated time. */
	step(dt) {
		this.procedureRuntime.setTime(this.elapsedMs / 1e3, this.stepCount);
		this.loopSystem.update(dt);
		const layers = this.context.layers.getAll();
		for (const layer of layers) {
			if (!layer.visible) continue;
			const isForceEnabled = this.forceSystem.isRegistered(layer);
			const isCollisionEnabled = this.collisionSystem.isRegistered(layer);
			const totalLayerForce = isForceEnabled ? this.forceSystem.getLayerForcesResult(layer) : void 0;
			const collisionOptions = isCollisionEnabled ? this.collisionSystem.getLayerCollisionOptions(layer) : void 0;
			const collidersLayers = isCollisionEnabled ? this.collisionSystem.getLayerColliders(layer) : [];
			const collidersParticles = collidersLayers.length > 0 ? this.context.layers.getParticles({ includeLayers: collidersLayers }) : [];
			for (const particle of layer.particles) {
				if (particle.isFreezed) continue;
				let updatePos = { ...particle.position };
				if (totalLayerForce) updatePos = this.forceSystem.applyForceToParticle(totalLayerForce, particle);
				if (isCollisionEnabled) {
					if (collisionOptions?.stopOnBounds) {
						if (this.collisionSystem.checkBoundsCollision(this.context.canvas, layer, particle, updatePos)) {
							this.collisionSystem.resolveCollisionResponse(particle, collisionOptions);
							continue;
						}
					}
					let isParticleCollision = false;
					for (const colliderParticle of collidersParticles) {
						if (particle.id === colliderParticle.id) continue;
						isParticleCollision = this.collisionSystem.checkParticleCollision(layer, particle, updatePos, colliderParticle);
						if (isParticleCollision) break;
					}
					if (isParticleCollision) continue;
				}
				particle.setPosition(updatePos.x, updatePos.y);
			}
		}
		this.loopSystem.checkLoop();
		if (this.procedureRuntime.hasChains()) {
			this.procedureRuntime.sync();
			this.modCompanion?.update(this.frameDuration / 1e3, this.procedureRuntime.getLayersView());
		} else {
			if (this.modCompanion) this.procedureRuntime.sync();
			this.modCompanion?.update(this.frameDuration / 1e3, this.context.layers);
		}
	}
};

// src/mods/palette/palettes.ts
const GAMEBOY = [
	"#0f380f",
	"#306230",
	"#8bac0f",
	"#9bbc0f"
];
const PICO8 = [
	"#000000",
	"#1d2b53",
	"#7e2553",
	"#008751",
	"#ab5236",
	"#5f574f",
	"#c2c3c7",
	"#fff1e8",
	"#ff004d",
	"#ffa300",
	"#ffec27",
	"#00e436",
	"#29adff",
	"#83769c",
	"#ff77a8",
	"#ffccaa"
];
const CGA = [
	"#000000",
	"#0000aa",
	"#00aa00",
	"#00aaaa",
	"#aa0000",
	"#aa00aa",
	"#aa5500",
	"#aaaaaa",
	"#555555",
	"#5555ff",
	"#55ff55",
	"#55ffff",
	"#ff5555",
	"#ff55ff",
	"#ffff55",
	"#ffffff"
];
const MONO = ["#000000", "#ffffff"];
const PALETTES = {
	gameboy: GAMEBOY,
	pico8: PICO8,
	cga: CGA,
	mono: MONO
};

// src/mods/palette/options.ts
const PRESETS = [
	"gameboy",
	"pico8",
	"cga",
	"mono"
];
const HEX_COLOR = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const RGB_COLOR = /^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*(?:,\s*([\d.]+%?)\s*)?\)$/;
function isColor(value) {
	return typeof value === "string" && (HEX_COLOR.test(value.trim()) || RGB_COLOR.test(value.trim()));
}
function normalizePaletteOptions(input) {
	const preset = input.preset ?? "pico8";
	if (!PRESETS.includes(preset)) throw new Error(`unknown palette preset: ${String(preset)}`);
	const dithering = numberOption(input.dithering, .5, 0, 1, "dithering");
	let colors;
	if (input.colors !== void 0) {
		if (!Array.isArray(input.colors)) throw new Error("colors must be an array");
		if (input.colors.length < 1 || input.colors.length > 16) throw new Error(`colors must contain 1 to ${16} entries`);
		colors = input.colors.map((color) => {
			if (!isColor(color)) throw new Error(`invalid palette color: ${String(color)}`);
			return color.trim();
		});
	}
	return {
		preset,
		dithering,
		...colors ? { colors } : {}
	};
}

// src/mods/palette/index.ts
const PALETTE_SHADER = {
	vertex: instancedVertex,
	fragment: `#version 300 es
    precision highp float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    uniform vec4 u_palette[${16}];
    uniform float u_palette_size;
    uniform float u_dithering;

    out vec4 outColor;

    float bayer4(vec2 position) {
      int x = int(mod(position.x, 4.0));
      int y = int(mod(position.y, 4.0));
      float matrix[16] = float[16](
         0.0,  8.0,  2.0, 10.0,
        12.0,  4.0, 14.0,  6.0,
         3.0, 11.0,  1.0,  9.0,
        15.0,  7.0, 13.0,  5.0
      );
      return matrix[x + y * 4] / 16.0;
    }

    void main() {
      float offset = (bayer4(gl_FragCoord.xy) - 0.5) * u_dithering * 0.12;
      vec3 target = clamp(v_color.rgb + offset, 0.0, 1.0);
      vec3 best = u_palette[0].rgb;
      float bestDistance = 1e9;

      for (int i = 0; i < ${16}; i++) {
        if (float(i) >= u_palette_size) {
          break;
        }

        vec3 candidate = u_palette[i].rgb;
        vec3 delta = target - candidate;
        float distance = dot(delta, delta);

        if (distance < bestDistance) {
          bestDistance = distance;
          best = candidate;
        }
      }

      outColor = vec4(best, v_color.a * v_brightness);
    }
  `.trim()
};
const paletteMod = defineMod({
	name: "palette",
	defaultOptions: {
		preset: "pico8",
		dithering: .5
	},
	shaders: PALETTE_SHADER,
	normalizeOptions: normalizePaletteOptions,
	uniforms: (options) => {
		const colors = options.colors ?? PALETTES[options.preset];
		const paletteData = new Float32Array(16 * 4);
		colors.forEach((color, index) => {
			paletteData.set(parseColorRGBA(color), index * 4);
		});
		return [
			{
				name: "u_palette[0]",
				type: "4fv",
				value: paletteData
			},
			{
				name: "u_palette_size",
				type: "1f",
				value: colors.length
			},
			{
				name: "u_dithering",
				type: "1f",
				value: options.dithering
			}
		];
	}
});

// src/mods/lcd/options.ts
function normalizeLcdOptions(input) {
	return { gap: numberOption(input.gap, .18, 0, .45, "gap") };
}

// src/mods/lcd/index.ts
const LCD_SHADER = {
	vertex: instancedVertex,
	fragment: `#version 300 es
    precision mediump float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    uniform float u_gap;

    out vec4 outColor;

    void main() {
      float column = floor(v_uv.x * 3.0);
      float local = fract(v_uv.x * 3.0);
      float gap = clamp(u_gap, 0.0, 0.45) * 0.5;
      float inside = step(gap, local) * step(local, 1.0 - gap);

      vec3 mask = vec3(
        step(0.5, column) * step(column, 1.5),
        step(1.5, column) * step(column, 2.5),
        step(2.5, column)
      );

      vec3 rgb = v_color.rgb * mask * inside;
      outColor = vec4(rgb, v_color.a * v_brightness);
    }
  `.trim()
};
const lcdMod = defineMod({
	name: "lcd",
	defaultOptions: { gap: .18 },
	shaders: LCD_SHADER,
	normalizeOptions: normalizeLcdOptions,
	uniforms: (options) => [{
		name: "u_gap",
		type: "1f",
		value: options.gap
	}]
});

// src/mods/crt/options.ts
function normalizeCrtOptions(input) {
	return {
		scanlines: numberOption(input.scanlines, .35, 0, 1, "scanlines"),
		vignette: numberOption(input.vignette, .25, 0, 1, "vignette"),
		flicker: numberOption(input.flicker, .05, 0, 1, "flicker"),
		curvature: numberOption(input.curvature, 0, 0, .5, "curvature")
	};
}

// src/mods/crt/index.ts
const CRT_SHADER = {
	vertex: `#version 300 es
    layout(location=0) in vec2 a_unit;
    layout(location=1) in vec2 a_offset;
    layout(location=2) in vec4 a_color;
    layout(location=3) in vec2 a_size;
    layout(location=4) in float a_brightness;

    uniform mat4 u_projection;
    uniform float u_curvature;

    out vec4 v_color;
    out float v_brightness;
    out vec2 v_uv;

    void main() {
      vec2 pos = a_offset + a_unit * a_size;
      vec4 clip = u_projection * vec4(pos, 0.0, 1.0);
      float radius = dot(clip.xy, clip.xy);
      clip.xy *= 1.0 + u_curvature * 0.25 * radius;
      gl_Position = clip;
      v_color = a_color;
      v_brightness = a_brightness;
      v_uv = a_unit;
    }
  `.trim(),
	fragment: `#version 300 es
    precision highp float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    uniform vec2 u_resolution;
    uniform float u_time;
    uniform float u_scanlines;
    uniform float u_vignette;
    uniform float u_flicker;

    out vec4 outColor;

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution;
      vec2 centered = (uv - 0.5) * 2.0;
      float radius = clamp(dot(centered, centered) * 0.5, 0.0, 1.0);

      float scan = 1.0 - u_scanlines * 0.5
        * (0.5 + 0.5 * sin(uv.y * u_resolution.y * 3.14159265));
      float vignette = 1.0 - u_vignette * radius;
      float flicker = 1.0 - u_flicker * 0.5
        * (0.5 + 0.5 * sin(u_time * 50.0 + sin(u_time * 7.0) * 2.0));

      vec3 rgb = v_color.rgb * scan * vignette * flicker * v_brightness;
      outColor = vec4(rgb, v_color.a * v_brightness);
    }
  `.trim()
};
const crtMod = defineMod({
	name: "crt",
	defaultOptions: {
		scanlines: .35,
		vignette: .25,
		flicker: .05,
		curvature: 0
	},
	shaders: CRT_SHADER,
	normalizeOptions: normalizeCrtOptions,
	uniforms: (options) => [
		{
			name: "u_scanlines",
			type: "1f",
			value: options.scanlines
		},
		{
			name: "u_vignette",
			type: "1f",
			value: options.vignette
		},
		{
			name: "u_flicker",
			type: "1f",
			value: options.flicker
		},
		{
			name: "u_curvature",
			type: "1f",
			value: options.curvature
		}
	]
});

// src/mods/phosphor/options.ts
function normalizePhosphorOptions(input) {
	return {
		persistenceMs: numberOption(input.persistenceMs, 600, 50, 5e3, "persistenceMs"),
		glow: numberOption(input.glow, .5, 0, 1, "glow"),
		maxTrailParticles: integerOption(input.maxTrailParticles, 2048, 64, 16384, "maxTrailParticles")
	};
}

// src/mods/phosphor/companion.ts
/**
* Phosphor keeps render-only afterimages at previous particle positions.
* Live particles are never dimmed; only the afterimages decay.
*/
var PhosphorCompanion = class {
	constructor(options) {
		this.previous = /* @__PURE__ */ new Map();
		this.afterimages = [];
		this.options = options;
	}
	update(dtSeconds, layers) {
		this.decayAfterimages(dtSeconds * 1e3);
		const seen = /* @__PURE__ */ new Set();
		layers.getAll().forEach((layer) => {
			if (!layer.visible) return;
			layer.particles.forEach((particle) => {
				seen.add(particle.id);
				this.trackParticle(layer, particle);
			});
		});
		this.previous.forEach((history, id) => {
			if (history.layer.visible && !seen.has(id)) this.previous.delete(id);
		});
	}
	configure(options) {
		this.options = normalizePhosphorOptions(options);
	}
	reset(_layers) {
		this.clear();
	}
	deactivate(_layers) {
		this.clear();
	}
	forgetLayer(layer) {
		this.previous.forEach((history, id) => {
			if (history.layer === layer || history.layer._id === layer._id) this.previous.delete(id);
		});
		this.afterimages = this.afterimages.filter((afterimage) => afterimage.layer !== layer && afterimage.layer._id !== layer._id);
	}
	getRenderParticles() {
		return this.afterimages.filter((afterimage) => afterimage.layer.visible && afterimage.particle.visible).map((afterimage) => afterimage.particle);
	}
	trackParticle(layer, particle) {
		const previous = this.previous.get(particle.id);
		const current = {
			x: particle.position.x,
			y: particle.position.y
		};
		if (!previous) {
			this.previous.set(particle.id, {
				...current,
				layer
			});
			return;
		}
		if (particle.isFreezed) {
			previous.x = current.x;
			previous.y = current.y;
			return;
		}
		if (previous.x !== current.x || previous.y !== current.y) this.spawnAfterimage(layer, particle, previous.x, previous.y);
		previous.x = current.x;
		previous.y = current.y;
		previous.layer = layer;
	}
	spawnAfterimage(layer, source, x, y) {
		if (source.brightness <= 0) return;
		const particle = new PaxelParticle({
			position: {
				x,
				y
			},
			width: source.size.x,
			height: source.size.y,
			color: source.getColor(),
			brightness: source.brightness
		});
		this.afterimages.push({
			particle,
			layer,
			ageMs: 0,
			initialBrightness: source.brightness
		});
		while (this.afterimages.length > this.options.maxTrailParticles) this.afterimages.shift();
	}
	decayAfterimages(dtMs) {
		this.afterimages.forEach((afterimage) => {
			afterimage.ageMs += dtMs;
			const remaining = 1 - afterimage.ageMs / this.options.persistenceMs;
			if (remaining <= 0) {
				afterimage.particle.setVisible(false);
				return;
			}
			afterimage.particle.setBrightness(afterimage.initialBrightness * remaining);
		});
		this.afterimages = this.afterimages.filter((afterimage) => afterimage.particle.visible);
	}
	clear() {
		this.previous.clear();
		this.afterimages = [];
	}
};

// src/mods/phosphor/index.ts
const PHOSPHOR_SHADER = {
	vertex: instancedVertex,
	fragment: `#version 300 es
    precision mediump float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    uniform float u_glow;

    out vec4 outColor;

    void main() {
      vec2 centered = v_uv * 2.0 - 1.0;
      float falloff = 1.0 - smoothstep(0.2, 1.0, length(centered));
      float glow = u_glow * falloff * v_brightness;
      vec3 rgb = v_color.rgb * (v_brightness + glow * 0.8);
      outColor = vec4(rgb, v_color.a * v_brightness);
    }
  `.trim()
};
const phosphorMod = defineMod({
	name: "phosphor",
	defaultOptions: {
		persistenceMs: 600,
		glow: .5,
		maxTrailParticles: 2048
	},
	shaders: PHOSPHOR_SHADER,
	blend: true,
	normalizeOptions: normalizePhosphorOptions,
	uniforms: (options) => [{
		name: "u_glow",
		type: "1f",
		value: options.glow
	}],
	createCompanion: (options) => new PhosphorCompanion(options)
});

// src/mods/registry.ts
const BUILTIN_MODS = [
	plainMod,
	paletteMod,
	lcdMod,
	crtMod,
	phosphorMod
];
var ModRegistry = class {
	constructor(definitions = BUILTIN_MODS) {
		this.definitions = /* @__PURE__ */ new Map();
		definitions.forEach((definition) => {
			this.definitions.set(definition.name, definition);
		});
	}
	get(name) {
		return this.definitions.get(name);
	}
	names() {
		return [...this.definitions.keys()];
	}
};

// src/mods/selection.ts
var ModSelection = class {
	constructor(registry = new ModRegistry()) {
		this.registry = registry;
		const plain = this.registry.get("plain");
		if (!plain) throw new Error("The plain mod must be registered");
		this.activeName = "plain";
		this.activeOptions = plain.normalizeOptions({});
	}
	get active() {
		const definition = this.registry.get(this.activeName);
		if (!definition) throw new Error(`The active mod is not registered: ${this.activeName}`);
		return {
			name: this.activeName,
			definition,
			options: this.activeOptions
		};
	}
	prepare(name, partial) {
		if (partial !== void 0 && (typeof partial !== "object" || partial === null || Array.isArray(partial))) {
			error("Invalid options for mod:", name);
			return;
		}
		const definition = this.registry.get(name);
		if (!definition) {
			error("Cannot find mod:", name);
			return;
		}
		const base = definition.name === this.activeName ? this.activeOptions : definition.defaultOptions;
		try {
			const options = definition.normalizeOptions({
				...base,
				...partial ?? {}
			});
			return {
				name: definition.name,
				definition,
				options,
				changed: definition.name !== this.activeName
			};
		} catch (cause) {
			error("Invalid options for mod:", name, cause instanceof Error ? cause.message : cause);
			return;
		}
	}
	commit(selection) {
		this.activeName = selection.name;
		this.activeOptions = selection.options;
	}
};

// src/renderer/index.ts
var PaxelRenderer = class {
	constructor(canvas, config = {
		canvas: {
			width: 640,
			height: 640
		},
		grid: {
			rows: 32,
			columns: 32
		},
		defaultLayer: "layer-1",
		init: true,
		canExport: true
	}) {
		this.canvas = canvas;
		this.config = config;
		this.inited = false;
		this.modSelection = new ModSelection();
		this.defaultDrawColor = "#000000";
		this.layersController = new LayersController();
		this.simulation = new Simulation({
			layers: this.layersController,
			canvas: this.canvas,
			onFrame: () => this.draw(),
			grid: this.getGridOptions()
		}, this.config.simulation);
		if (this.config.init) this.init();
	}
	init() {
		if (this.inited) {
			warn("Paxel Renderer yet inited!");
			return;
		}
		this.setCanvas();
		this.graphicsApi = new WebGlCanvasApi(this.canvas, { canExport: this.config.canExport });
		if (this.graphicsApi.inited) {
			const activeMod = this.modSelection.active;
			if (!this.graphicsApi.setMod(activeMod.definition, activeMod.options)) {
				error("Cannot apply the selected mod:", activeMod.name);
				return;
			}
			const gridOptions = this.getGridOptions();
			this.simulation.setGridOptions(gridOptions);
			this.gridController = new GridController(gridOptions);
			const firstLayer = this.layersController.getByIndex(0);
			if (firstLayer) this.gridController.setLayer(firstLayer);
			this.addLayer(this.config.defaultLayer);
			if (this.config?.defaultColor) this.defaultDrawColor = this.config.defaultColor;
			this.inited = true;
		}
	}
	resize() {
		this.graphicsApi.resize();
		this.simulation.setGridOptions(this.getGridOptions());
		if (this.inited) this.draw();
	}
	setBackgroundColor(color) {
		this.graphicsApi.backgroundColor = color;
		this.draw();
	}
	setCanvas() {
		const canvasWidth = this.config.canvas.width;
		const canvasHeight = this.config.canvas.height;
		this.canvas.style.width = `${canvasWidth}px`;
		this.canvas.style.height = `${canvasHeight}px`;
		const dpr = window.devicePixelRatio || 1;
		const cssW = canvasWidth;
		const cssH = canvasHeight;
		this.canvas.width = cssW * dpr;
		this.canvas.height = cssH * dpr;
	}
	updateConfig(config) {
		if (config.canvas !== void 0) {
			this.config.canvas = config.canvas;
			this.setCanvas();
			this.simulation.setGridOptions(this.getGridOptions());
		}
		if (config.grid !== void 0) {
			this.config.grid = config.grid;
			const gridOptions = this.getGridOptions();
			this.simulation.setGridOptions(gridOptions);
			this.gridController.setGridOptions(gridOptions);
			this.layersController.resizeParticles(gridOptions.cellSize, gridOptions.cellSize);
			this.draw();
		}
		if (config.canExport !== void 0) {
			this.config.canExport = config.canExport;
			this.graphicsApi.canExport = config.canExport;
		}
	}
	requireActiveLayer() {
		if (!this.gridController) throw new TypeError("Grid is not initialized");
		if (!this.gridController.getLayer()) throw new Error("No active layer");
	}
	drawAt(x, y, color, targetLayer) {
		if (targetLayer) this.setActiveLayer(targetLayer);
		this.requireActiveLayer();
		const drawColor = color ?? this.defaultDrawColor;
		this.gridController.setCellAtPosition(x, y, drawColor);
		this.draw();
	}
	removeAt(x, y, targetLayer) {
		if (targetLayer) this.setActiveLayer(targetLayer);
		this.requireActiveLayer();
		this.gridController.removeCellAtPosition(x, y);
		this.draw();
	}
	putPixel(row, column, color, targetLayer) {
		if (targetLayer) this.setActiveLayer(targetLayer);
		this.requireActiveLayer();
		const drawColor = color ?? this.defaultDrawColor;
		this.gridController.setCellInGrid(row, column, drawColor);
		this.draw();
	}
	/**
	* Writes several grid positions to one Layer and redraws once.
	*
	* Positions are applied in order, so a repeated integer coordinate keeps its
	* last color and does not duplicate the particle. An omitted color falls back
	* to the default draw color. An empty array does nothing: no active Layer
	* change and no draw.
	*
	* This batches write bursts, not per-frame rendering: the single redraw
	* happens after the whole array is written.
	*/
	putPixels(pixels, targetLayer) {
		if (pixels.length === 0) return;
		pixels.forEach((pixel, index) => {
			if (!pixel || !Number.isInteger(pixel.row) || !Number.isInteger(pixel.column)) throw new TypeError(`Pixel write ${index} must have integer row and column`);
		});
		if (targetLayer) this.setActiveLayer(targetLayer);
		this.requireActiveLayer();
		for (const pixel of pixels) {
			const drawColor = pixel.color ?? this.defaultDrawColor;
			this.gridController.setCellInGrid(pixel.row, pixel.column, drawColor);
		}
		this.draw();
	}
	removePixel(row, column, targetLayer) {
		if (targetLayer) this.setActiveLayer(targetLayer);
		this.requireActiveLayer();
		this.gridController.removeCell(row, column);
		this.draw();
	}
	/**
	* Add force to the motion mode simulation
	* @param name force name
	* @param force vector representing x and y units on grid per step
	*/
	createForce(name, forceVector) {
		this.simulation.forceSystem.upsertForce(name, forceVector);
	}
	removeForce(name) {
		this.simulation.forceSystem.removeForce(name);
	}
	applyForce(layerName, apply = true) {
		const layer = this.layersController.getByName(layerName);
		if (!layer) {
			error("Cannot apply force to layer: ", layerName);
			return;
		}
		this.simulation.forceSystem.apply(layer, apply);
	}
	setForceOnLayer(layerName, forceName) {
		const layer = this.layersController.getByName(layerName);
		if (layer) this.simulation.forceSystem.addForceToLayer(layer, forceName);
	}
	removeForceFromLayer(layerName, forceName) {
		const layer = this.layersController.getByName(layerName);
		if (layer) this.simulation.forceSystem.removeForceFromLayer(layer, forceName);
	}
	/**
	* Set the time duration before simulation loops in seconds
	* 
	* @param loopTime seconds before loop
	*/
	setLoopDuration(loopTime) {
		return this.simulation.setLoopDuration(loopTime);
	}
	applyLoop(layerName, apply = true) {
		const layer = this.layersController.getByName(layerName);
		if (!layer) {
			error("Cannot apply loop to layer: ", layerName);
			return;
		}
		this.simulation.loopSystem.apply(layer, apply);
	}
	applyCollision(layerName, apply = true) {
		const layer = this.layersController.getByName(layerName);
		if (!layer) {
			error("Cannot apply collision to layer: ", layerName);
			return;
		}
		this.simulation.collisionSystem.apply(layer, apply);
	}
	addLayer(name, addLayerConfig = {
		force: true,
		loop: true,
		collision: true
	}) {
		if (!name) {
			warn("Cannot add layer with invalid name: ", name);
			return;
		}
		if (!!this.layersController.getByName(name)) {
			warn("Cannot add layer with name of existing layer: ", name);
			return;
		}
		const layer = this.layersController.create(name);
		if (this.gridController && !this.gridController.getLayer()) this.gridController.setLayer(this.layersController.getByIndex(0));
		const { force, loop, collision } = addLayerConfig;
		if (force !== void 0) this.simulation.forceSystem.apply(layer, force);
		if (loop !== void 0) this.simulation.loopSystem.apply(layer, loop);
		if (collision !== void 0) this.simulation.collisionSystem.apply(layer, collision);
		return name;
	}
	removeLayerByName(name) {
		const layer = this.layersController.getByName(name);
		const removed = this.layersController.drop(name);
		if (removed < 0 || !layer) return removed;
		this.simulation.forgetLayer(layer);
		if (this.gridController && this.gridController.getLayer() === layer) {
			const nextLayer = this.layersController.getByIndex(0);
			if (nextLayer) this.gridController.setLayer(nextLayer);
			else this.gridController.clearLayer();
		}
		this.draw();
		return removed;
	}
	getActiveLayer() {
		return (this.gridController?.getLayer())?.name ?? "";
	}
	setActiveLayer(name) {
		const layer = this.layersController.getByName(name);
		if (layer) this.gridController.setLayer(layer);
	}
	setLayerVisibility(name, visible) {
		this.layersController.setVisible(name, visible);
		this.draw();
	}
	setLayerCollision(name, collisionOptions) {
		const layer = this.layersController.getByName(name);
		if (layer) this.simulation.collisionSystem.setLayerCollisionOptions(layer, collisionOptions);
	}
	getLayers() {
		return this.layersController.list();
	}
	changeLayerOrder(name, index) {
		this.layersController.changeOrder(name, index);
		this.draw();
	}
	clearLayer(name) {
		this.layersController.clear(name);
		this.draw();
	}
	clearAllLayers() {
		this.layersController.clearAll();
		this.draw();
	}
	setFPS(fps) {
		this.simulation.setFPS(fps);
	}
	/**
	* Selects a built-in mod. The previous mod stays active on invalid input or
	* shader failure. Option updates for the active mod reuse the program.
	*/
	setMod(name, options) {
		const selection = this.modSelection.prepare(name, options);
		if (!selection) return false;
		if (this.graphicsApi && !this.graphicsApi.setMod(selection.definition, selection.options)) return false;
		if (selection.changed) {
			const companion = selection.definition.createCompanion ? selection.definition.createCompanion(selection.options) : null;
			this.simulation.setModCompanion(companion);
		} else this.simulation.configureModCompanion(selection.options);
		this.modSelection.commit(selection);
		this.draw();
		return true;
	}
	/**
	* Replaces the render-only procedure chain for one layer.
	* Returns false for a missing layer or invalid options without changing the
	* previous chain. An empty array removes every procedure from the layer.
	*/
	setLayerProcedures(layerName, chain) {
		const layer = this.layersController.getByName(layerName);
		if (!layer) {
			error("Cannot apply procedures to missing layer:", layerName);
			return false;
		}
		if (!this.simulation.setLayerProcedures(layer, chain)) return false;
		this.draw();
		return true;
	}
	/**
	* Renders an exact fixed-step frame while playback is stopped. A backward
	* index rewinds and replays; invalid indices or running playback return false.
	*/
	renderFrame(frameIndex) {
		return this.simulation.renderFrame(frameIndex);
	}
	start() {
		this.simulation.start();
	}
	reset() {
		this.simulation.reset();
	}
	stop() {
		this.simulation.stop();
	}
	draw() {
		if (!this.graphicsApi) return;
		this.graphicsApi.draw(this.getGridOptions(), [...this.simulation.modRenderParticles, ...this.simulation.getRenderParticles()], this.simulation.playbackTimeSeconds, this.modSelection.active);
	}
	getCellSize() {
		return Math.floor(this.canvas.width / this.config.grid.columns);
	}
	getGridOptions() {
		return {
			rows: this.config.grid.rows,
			columns: this.config.grid.columns,
			cellSize: this.getCellSize()
		};
	}
};

export { PaxelRenderer };