/** কালো shader: কোনো element-এ {@attach ink} দিয়ে ব্যবহার করুন (canvas-এ)। */
export function ink(canvas: HTMLCanvasElement) {
	const gl = canvas.getContext('webgl');
	if (!gl) return;
	const program = gl.createProgram()!;
	for (const [type, source] of [
		[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],
		[gl.FRAGMENT_SHADER, `precision mediump float;uniform vec2 r;uniform float t;
		void main(){vec2 q=gl_FragCoord.xy/r.y*2.2;
		for(float i=1.;i<4.;i++){q.x+=.55/i*sin(i*q.y+t*.5);q.y+=.45/i*cos(i*q.x+t*.4);}
		float a=.5+.5*sin(q.x+q.y);
		gl_FragColor=vec4(vec3(a*a*.13+pow(1.-abs(a-.5)*2.,6.)*.14),1.);}`]
	] as const) {
		const shader = gl.createShader(type)!;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const p = gl.getAttribLocation(program, 'p');
	gl.enableVertexAttribArray(p);
	gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
	const r = gl.getUniformLocation(program, 'r');
	const t = gl.getUniformLocation(program, 't');
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let frame = 0;
	const draw = (ms: number) => {
		canvas.width = canvas.clientWidth;
		canvas.height = canvas.clientHeight;
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.uniform2f(r, canvas.width, canvas.height);
		gl.uniform1f(t, ms / 1000);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		if (!still) frame = requestAnimationFrame(draw);
	};
	frame = requestAnimationFrame(draw);
	return () => cancelAnimationFrame(frame);
}

/** শুধু mouse hover-এ 3D tilt */
export function tilt(node: HTMLElement) {
	const move = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const b = node.getBoundingClientRect();
		const x = (e.clientX - b.left) / b.width - 0.5;
		const y = 0.5 - (e.clientY - b.top) / b.height;
		node.style.transform = `perspective(700px) rotateX(${y * 10}deg) rotateY(${x * 10}deg)`;
	};
	const leave = () => (node.style.transform = '');
	node.addEventListener('pointermove', move);
	node.addEventListener('pointerleave', leave);
	return () => {
		node.removeEventListener('pointermove', move);
		node.removeEventListener('pointerleave', leave);
	};
}
