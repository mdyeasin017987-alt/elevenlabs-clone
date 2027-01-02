<script lang="ts">
	const vertex = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
	const fragment = `
		precision mediump float;
		uniform vec2 r; uniform float t;
		void main(){
			vec2 q = gl_FragCoord.xy / r.y * 2.2;
			for (float i = 1.0; i < 4.0; i++) {
				q.x += 0.55 / i * sin(i * q.y + t * 0.5);
				q.y += 0.45 / i * cos(i * q.x + t * 0.4);
			}
			float a = 0.5 + 0.5 * sin(q.x + q.y);
			float b = 0.5 + 0.5 * sin(q.x * 1.6 - q.y + t * 0.3);
			vec3 col = mix(vec3(1.0,0.76,0.28), vec3(1.0,0.30,0.60), smoothstep(0.2,0.8,a));
			col = mix(col, vec3(1.0,0.68,0.80), b * 0.4);
			col += vec3(1.0,0.93,0.65) * pow(1.0 - abs(a - 0.5) * 2.0, 6.0) * 0.45;
			gl_FragColor = vec4(col, 1.0);
		}`;

	function shade(canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl');
		if (!gl) return;
		const program = gl.createProgram()!;
		for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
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

		function draw(ms: number) {
			const dpr = Math.min(devicePixelRatio || 1, 2);
			const w = Math.round(canvas.clientWidth * dpr);
			const h = Math.round(canvas.clientHeight * dpr);
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
				gl!.viewport(0, 0, w, h);
			}
			gl!.uniform2f(r, w, h);
			gl!.uniform1f(t, ms / 1000);
			gl!.drawArrays(gl!.TRIANGLES, 0, 3);
			if (!still) frame = requestAnimationFrame(draw);
		}
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}
</script>

<div class="absolute inset-0 -z-10 bg-linear-to-br from-[#ffd46b] via-[#ff5fa2] to-[#ffb347]">
	<canvas {@attach shade} class="size-full" aria-hidden="true"></canvas>
</div>
