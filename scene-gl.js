"use strict";
// Shared depth-tested WebGL2 renderer for non-orbit labs. Camera space and scale match viewer.js.
function sceneRenderer(surface) {
  const gl = surface.getContext("webgl2", { alpha: true, antialias: true, depth: true, stencil: true, premultipliedAlpha: true });
  if (!gl) return null;

  function compile(type, body) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, "#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\n" + body);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function link(vsBody, fsShader) {
    const prog = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, vsBody);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fsShader);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    return prog;
  }

  // Half the width that the lamp lights, in world units. Every lab fits inside it at every setting.
  const LAMP_SPAN = 4.2;

  const INST_VS = `
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec3 aCol0;
    layout(location=3) in vec3 aCol1;
    layout(location=4) in vec3 aCol2;
    layout(location=5) in vec3 aOrigin;
    layout(location=6) in vec4 aColor;
    layout(location=7) in vec4 aMeta;
    uniform mat3 view;
    uniform vec4 frame;
    uniform float grow;
    out vec3 vNormal, vAt;
    out vec4 vColor;
    flat out vec4 vMeta;
    void main() {
      // A cone narrows to a point at its far end, which tips its sides forward.
      float cone = aMeta.z;
      vec3 at = vec3(aPos.xy * (1.0 - cone * aPos.z), aPos.z), n = vec3(aNorm.xy, aNorm.z + cone);
      vec3 worldPos = aOrigin + aCol0 * at.x + aCol1 * at.y + aCol2 * at.z;
      vec3 worldN = aCol0 * (n.x / max(dot(aCol0, aCol0), 1e-10))
                  + aCol1 * (n.y / max(dot(aCol1, aCol1), 1e-10))
                  + aCol2 * (n.z / max(dot(aCol2, aCol2), 1e-10));
      vNormal = view * worldN;
      vColor = aColor;
      vMeta = aMeta;
      if (grow > 0.0) worldPos += normalize(worldN) * grow;
      vAt = view * worldPos;
      gl_Position = vec4(vAt.xy * frame.xy + frame.zw, -vAt.z * 0.12, 1.0);
    }`;

  const FACE_VS = `
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec4 aColor;
    layout(location=3) in vec4 aMeta;
    uniform mat3 view;
    uniform vec4 frame;
    out vec3 vNormal, vAt;
    out vec4 vColor;
    flat out vec4 vMeta;
    void main() {
      vNormal = view * aNorm;
      vColor = aColor;
      vMeta = aMeta;
      vAt = view * aPos;
      gl_Position = vec4(vAt.xy * frame.xy + frame.zw, -vAt.z * 0.12, 1.0);
    }`;

  const FRAG_SRC = `
    in vec3 vNormal, vAt;
    in vec4 vColor;
    flat in vec4 vMeta;
    uniform bool picking;
    uniform mat3 view;
    uniform mat3 lamp;   // lamp axes in camera space. The last one points at the lamp.
    uniform vec4 screen; // buffer size, pixels per world unit, shadow softness
    uniform sampler2D nearMap;
    uniform sampler2DShadow shadeMap;
    uniform sampler2D groundMap;
    out vec4 outColor;

    // Reflected room: two softboxes above a pale floor, as in a product photo.
    float softbox(vec3 d, vec3 to, vec2 size) {
      vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), to)), y = cross(to, x);
      float z = dot(d, to);
      vec2 q = abs(vec2(dot(d, x), dot(d, y)) / max(z, 0.001)) / size;
      return step(0.001, z) * smoothstep(1.12, 0.88, q.x) * smoothstep(1.12, 0.88, q.y);
    }
    vec3 studio(vec3 d) {
      return mix(vec3(0.40, 0.39, 0.41), vec3(0.72, 0.79, 0.90), smoothstep(-0.7, 0.8, d.y))
        + 2.6 * softbox(d, normalize(vec3(-0.52, 0.66, 0.54)), vec2(0.50, 0.36))
        + 0.9 * softbox(d, normalize(vec3(0.86, 0.18, 0.42)), vec2(0.16, 0.62));
    }
    // Neighbors that rise above the surface block some of the ambient light.
    float openness(vec3 N) {
      float sum = 0.0;
      for (int i = 0; i < 16; i++) {
        float turn = float(i) * 2.39996;
        vec2 o = 0.42 * (float(i) + 0.5) / 16.0 * vec2(cos(turn), sin(turn));
        float z = (0.5 - texture(nearMap, (gl_FragCoord.xy + o * screen.z) / screen.xy).r) * 2.0 / 0.12;
        vec3 v = vec3(o, z - vAt.z);
        sum += max(0.0, dot(v, N) - 0.012) / (dot(v, v) + 0.012);
      }
      return 1.0 / (1.0 + 0.11 * sum);
    }
    float sunlight() {
      vec3 p = vAt * lamp;
      vec3 spot = vec3(p.xy / LAMP_SPAN, -p.z * 0.12 - 0.0027);
      float open = 0.0;
      for (int i = 0; i < 8; i++) {
        float turn = float(i) * 2.39996;
        open += texture(shadeMap, (spot + vec3(screen.w * sqrt(float(i) / 8.0) * vec2(cos(turn), sin(turn)), 0.0)) * 0.5 + 0.5);
      }
      return open / 8.0;
    }
    void main() {
      if (picking) {
        int id = int(vMeta.x + 0.5);
        outColor = vec4(float(id & 255) / 255.0, float(id >> 8) / 255.0, 0.0, 1.0);
        return;
      }
      bool flatFace = vMeta.w > 1.5;
      vec3 N = normalize(gl_FrontFacing ? vNormal : -vNormal);
      float edge = 1.0 - max(N.z, 0.0);
      float alpha = vColor.a, open = alpha < 0.99 ? 1.0 : openness(N);
      vec3 base = vMeta.w > 2.5 ? texture(groundMap, (vAt * view).xz * 0.4).rgb : pow(vColor.rgb, vec3(2.2));
      vec3 lit = base * (mix(vec3(0.34, 0.33, 0.36), vec3(0.60, 0.66, 0.76), N.y * 0.5 + 0.5) * open
        + vec3(1.10, 1.05, 0.97) * max(dot(N, lamp[2]), 0.0) * sunlight());
      lit = mix(lit, vec3(0.62, 0.68, 0.74), 0.16 * smoothstep(0.3, -2.6, vAt.z));
      if (vMeta.y > 0.5) lit += base * 0.10 + 0.10 * edge * edge;
      vec3 shine = studio(reflect(vec3(0.0, 0.0, -1.0), N)) * mix(0.045, 0.75, pow(edge, 5.0)) * (0.3 + 0.7 * open);
      if (flatFace || !gl_FrontFacing) shine *= 0.2;
      if (alpha < 0.99 && !flatFace) alpha = gl_FrontFacing ? mix(alpha, min(1.0, alpha + 0.5), edge * edge) : alpha * 0.6;
      vec3 c = lit + shine / max(alpha, 0.05);
      outColor = vec4(pow(c * (1.0 + 0.12 * c) / (1.0 + 0.22 * c), vec3(1.0 / 2.2)) * alpha, alpha);
    }`.replace("LAMP_SPAN", LAMP_SPAN.toFixed(1));

  const fragShader = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  const plainShader = compile(gl.FRAGMENT_SHADER, "uniform vec4 fill; out vec4 outColor; void main() { outColor = fill; }");
  function program(vsBody, shader) {
    const prog = link(vsBody, shader), u = {};
    for (const k of ["view", "frame", "grow", "fill", "picking", "lamp", "screen", "nearMap", "shadeMap", "groundMap"]) u[k] = gl.getUniformLocation(prog, k);
    return { prog, u };
  }
  const shadedInst = program(INST_VS, fragShader), shadedFace = program(FACE_VS, fragShader);
  const plainInst = program(INST_VS, plainShader), plainFace = program(FACE_VS, plainShader);
  gl.deleteShader(fragShader);
  gl.deleteShader(plainShader);

  function makeSphere(segLon, segLat) {
    const verts = [], index = [];
    for (let j = 0; j <= segLat; j++) for (let i = 0; i <= segLon; i++) {
      const a = i / segLon * Math.PI * 2, b = (j / segLat - 0.5) * Math.PI;
      const x = Math.cos(b) * Math.cos(a), y = Math.sin(b), z = Math.cos(b) * Math.sin(a);
      verts.push(x, y, z, x, y, z);
      if (i < segLon && j < segLat) {
        const p = j * (segLon + 1) + i, q = p + segLon + 1;
        index.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
    return { data: new Float32Array(verts), index: new Uint16Array(index), count: index.length };
  }
  function makeCylinder(seg) {
    const verts = [];
    const push = (a, z) => {
      const x = Math.cos(a), y = Math.sin(a);
      verts.push(x, y, z, x, y, 0);
    };
    for (let i = 0; i < seg; i++) {
      const a0 = i * Math.PI * 2 / seg, a1 = (i + 1) * Math.PI * 2 / seg;
      push(a0, 0); push(a1, 0); push(a0, 1);
      push(a0, 1); push(a1, 0); push(a1, 1);
    }
    return { data: new Float32Array(verts), index: new Uint16Array(verts.length / 6).map((_, i) => i), count: verts.length / 6 };
  }

  // Layout per instance: col0(3) col1(3) col2(3) origin(3) color(4) meta(4) = 20 floats
  const INST_FLOATS = 20, INST_STRIDE = INST_FLOATS * 4;
  const instBuf = gl.createBuffer();
  function setupMeshVao(mesh) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    const attrs = [[2, 3, 0], [3, 3, 3], [4, 3, 6], [5, 3, 9], [6, 4, 12], [7, 4, 16]];
    for (const [loc, size, off] of attrs) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, INST_STRIDE, off * 4);
      gl.vertexAttribDivisor(loc, 1);
    }
    gl.bindVertexArray(null);
    return { vao, count: mesh.count };
  }
  const sphereVao = setupMeshVao(makeSphere(36, 20));
  const dotVao = setupMeshVao(makeSphere(10, 6)); // for tiny spheres without an outline: an electron cloud has thousands
  const cylVao = setupMeshVao(makeCylinder(20));

  // Layout per face vertex: pos(3) norm(3) color(4) meta(4) = 14 floats
  const FACE_FLOATS = 14, FACE_STRIDE = FACE_FLOATS * 4;
  const faceVao = gl.createVertexArray();
  const faceBuf = gl.createBuffer();
  gl.bindVertexArray(faceVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, faceBuf);
  const fAttrs = [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 4, 10]];
  for (const [loc, size, off] of fAttrs) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, FACE_STRIDE, off * 4);
  }
  gl.bindVertexArray(null);

  const colorCache = new Map();
  function parseColor(css) {
    if (!css) return [0.5, 0.5, 0.5, 1];
    let hit = colorCache.get(css);
    if (hit) return hit;
    const hex = String(css).trim().replace(/^#/, "");
    let r = 0.5, g = 0.5, b = 0.5, a = 1;
    if (hex.length === 3 || hex.length === 4) {
      r = parseInt(hex[0] + hex[0], 16) / 255;
      g = parseInt(hex[1] + hex[1], 16) / 255;
      b = parseInt(hex[2] + hex[2], 16) / 255;
      if (hex.length === 4) a = parseInt(hex[3] + hex[3], 16) / 255;
    } else if (hex.length === 6 || hex.length === 8) {
      r = parseInt(hex.slice(0, 2), 16) / 255;
      g = parseInt(hex.slice(2, 4), 16) / 255;
      b = parseInt(hex.slice(4, 6), 16) / 255;
      if (hex.length === 8) a = parseInt(hex.slice(6, 8), 16) / 255;
    }
    hit = [r, g, b, a];
    colorCache.set(css, hit);
    return hit;
  }

  function packInst(list) {
    const out = new Float32Array(list.length * INST_FLOATS);
    for (let i = 0; i < list.length; i++) {
      const it = list[i], o = i * INST_FLOATS;
      out[o] = it.c0[0]; out[o + 1] = it.c0[1]; out[o + 2] = it.c0[2];
      out[o + 3] = it.c1[0]; out[o + 4] = it.c1[1]; out[o + 5] = it.c1[2];
      out[o + 6] = it.c2[0]; out[o + 7] = it.c2[1]; out[o + 8] = it.c2[2];
      out[o + 9] = it.p[0]; out[o + 10] = it.p[1]; out[o + 11] = it.p[2];
      out[o + 12] = it.r; out[o + 13] = it.g; out[o + 14] = it.b; out[o + 15] = it.a;
      out[o + 16] = it.id; out[o + 17] = it.active; out[o + 18] = it.cone ? 1 : 0; out[o + 19] = it.kind;
    }
    return out;
  }

  function packFaces(list) {
    const out = new Float32Array(list.length * 3 * FACE_FLOATS);
    let o = 0;
    for (const tri of list) {
      for (const v of tri.pts) {
        out[o++] = v[0]; out[o++] = v[1]; out[o++] = v[2];
        out[o++] = tri.n[0]; out[o++] = tri.n[1]; out[o++] = tri.n[2];
        out[o++] = tri.r; out[o++] = tri.g; out[o++] = tri.b; out[o++] = tri.a;
        out[o++] = tri.id; out[o++] = tri.active; out[o++] = tri.outline; out[o++] = tri.kind;
      }
    }
    return out;
  }

  function buildBatches(shapes, selected, solo, pickingOnly) {
    const partNames = [""], partIds = new Map();
    const idOf = name => {
      if (!name) return 0;
      let id = partIds.get(name);
      if (!id) { id = partNames.length; partIds.set(name, id); partNames.push(name); }
      return id;
    };
    const opaqueSpheres = [], opaqueDots = [], opaqueCyls = [], opaqueFaces = [], groundFaces = [], groundCyls = [];
    const transItems = [];

    for (const item of shapes) {
      if (solo && item.part !== selected) continue;
      if (pickingOnly && (!item.part || item.pick === false)) continue;
      const [cr, cg, cb, ca] = parseColor(item.color);
      const alpha = (item.alpha ?? 1) * ca;
      if (alpha <= 0.001 && !pickingOnly) continue;
      const id = idOf(item.part);
      const active = selected && !solo && item.part === selected ? 1 : 0;
      const outline = item.outline === false ? 0 : 1;
      const isTrans = !pickingOnly && alpha < 0.99;

      if (item.type === "rod") {
        const dx = item.b[0] - item.a[0], dy = item.b[1] - item.a[1], dz = item.b[2] - item.a[2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 1e-6) continue;
        const c2 = [dx, dy, dz];
        const nx = dx / len, ny = dy / len, nz = dz / len;
        const refX = Math.abs(ny) < 0.9 ? 0 : 1, refY = Math.abs(ny) < 0.9 ? 1 : 0;
        let rx = refY * nz, ry = -refX * nz, rz = refX * ny - refY * nx;
        const rl = Math.hypot(rx, ry, rz) || 1;
        rx /= rl; ry /= rl; rz /= rl;
        const ux = ny * rz - nz * ry, uy = nz * rx - nx * rz, uz = nx * ry - ny * rx;
        const rad = item.r;
        const cyl = {
          c0: [rx * rad, ry * rad, rz * rad], c1: [ux * rad, uy * rad, uz * rad], c2,
          p: item.a, mid: [(item.a[0] + item.b[0]) * 0.5, (item.a[1] + item.b[1]) * 0.5, (item.a[2] + item.b[2]) * 0.5],
          r: cr, g: cg, b: cb, a: pickingOnly ? 1 : alpha, id, active, outline, cone: item.cone, kind: 1, mesh: "cyl"
        };
        if (item.ground) groundCyls.push(cyl);
        else if (isTrans) transItems.push(cyl);
        else opaqueCyls.push(cyl);
        if (rad >= 0.018 && !isTrans) {
          // Round ends, or a nearly flat base behind a cone.
          const cap = rad * (item.cone ? 0.2 : 1);
          for (const end of item.cone ? [item.a] : [item.a, item.b]) {
            opaqueSpheres.push({
              c0: cyl.c0, c1: cyl.c1, c2: [nx * cap, ny * cap, nz * cap], p: end, mid: end,
              r: cr, g: cg, b: cb, a: pickingOnly ? 1 : alpha, id, active, outline, kind: 0, mesh: "sphere"
            });
          }
        }
      } else if (item.type === "face") {
        const pts = item.points;
        if (!pts || pts.length < 3) continue;
        const p0 = pts[0], p1 = pts[1], p2 = pts[2];
        const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
        const e2x = p2[0] - p0[0], e2y = p2[1] - p0[1], e2z = p2[2] - p0[2];
        const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
        const nl = Math.hypot(nx, ny, nz) || 1;
        const norm = [nx / nl, ny / nl, nz / nl];
        for (let i = 1; i < pts.length - 1; i++) {
          const a = p0, b = pts[i], c = pts[i + 1];
          const tri = {
            pts: [a, b, c], n: norm,
            mid: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3],
            r: cr, g: cg, b: cb, a: pickingOnly ? 1 : alpha, id, active, outline, kind: item.ground && last.ground ? 3 : 2, mesh: "face"
          };
          if (item.ground) groundFaces.push(tri);
          else if (isTrans) transItems.push(tri);
          else opaqueFaces.push(tri);
        }
      } else {
        const rx = item.radii ? item.radii[0] : item.r;
        const ry = item.radii ? item.radii[1] : item.r;
        const rz = item.radii ? item.radii[2] : item.r;
        const sph = {
          c0: [rx, 0, 0], c1: [0, ry, 0], c2: [0, 0, rz], p: item.p, mid: item.p,
          r: cr, g: cg, b: cb, a: pickingOnly ? 1 : alpha, id, active, outline, kind: 0, mesh: "sphere"
        };
        if (isTrans) transItems.push(sph);
        else (outline || rx > 0.06 ? opaqueSpheres : opaqueDots).push(sph);
      }
    }
    return { partNames, opaqueSpheres, opaqueDots, opaqueCyls, opaqueFaces, groundFaces, groundCyls, transItems };
  }

  function applyCommon({ prog, u }, pass) {
    gl.useProgram(prog);
    gl.uniformMatrix3fv(u.view, false, pass.view);
    gl.uniform4f(u.frame, ...pass.frame);
    gl.uniform1f(u.grow, pass.grow || 0);
    if (pass.fill) return gl.uniform4f(u.fill, ...pass.fill);
    gl.uniform1i(u.picking, pass.picking);
    gl.uniform1i(u.nearMap, 0);
    gl.uniform1i(u.shadeMap, 1);
    gl.uniform1i(u.groundMap, 2);
    if (pass.picking) return;
    gl.uniformMatrix3fv(u.lamp, false, pass.lamp);
    gl.uniform4f(u.screen, ...pass.screen);
  }

  function drawInstBatch(vaoObj, list, pass) {
    if (!list.length) return;
    applyCommon(pass.fill ? plainInst : shadedInst, pass);
    gl.bindVertexArray(vaoObj.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, packInst(list), gl.DYNAMIC_DRAW);
    gl.drawElementsInstanced(gl.TRIANGLES, vaoObj.count, gl.UNSIGNED_SHORT, 0, list.length);
  }

  function drawFaceBatch(list, pass) {
    if (!list.length) return;
    applyCommon(pass.fill ? plainFace : shadedFace, pass);
    gl.bindVertexArray(faceVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, faceBuf);
    gl.bufferData(gl.ARRAY_BUFFER, packFaces(list), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, list.length * 3);
  }

  function drawOpaque(batches, pass) {
    drawInstBatch(sphereVao, batches.opaqueSpheres, pass);
    drawInstBatch(dotVao, batches.opaqueDots, pass);
    drawInstBatch(cylVao, batches.opaqueCyls, pass);
    drawFaceBatch(batches.opaqueFaces, pass);
  }

  // Depth pictures of the opaque shapes: from the camera for crevices, from the lamp for shadows.
  function depthMap(unit, filter) {
    const map = gl.createTexture(), buffer = gl.createFramebuffer();
    let size = "";
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, map);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
    ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    if (filter === gl.LINEAR) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    return (w, h, batches, view, frame) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, map);
      if (size !== w + "x" + h) {
        size = w + "x" + h;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
      gl.viewport(0, 0, w, h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawOpaque(batches, { view, frame, fill: [0, 0, 0, 1] });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
  }
  const nearDepth = depthMap(0, gl.NEAREST), lampDepth = depthMap(1, gl.LINEAR);

  const groundTexture = gl.createTexture();
  let groundPhoto;
  function setGround(photo) {
    if (photo === groundPhoto) return;
    groundPhoto = photo;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, groundTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, photo);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  // Outline the selected part where the part itself is not visible: a dark line inside a white one.
  function drawOutline(batches, view, frame, k) {
    const chosen = mesh => [...(mesh === "cyl" ? batches.opaqueCyls : batches.opaqueSpheres), ...batches.transItems]
      .filter(item => item.active && item.mesh === mesh);
    const spheres = chosen("sphere"), cyls = chosen("cyl"), lined = list => list.filter(item => item.outline);
    gl.enable(gl.STENCIL_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.stencilFunc(gl.ALWAYS, 1, 1);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.colorMask(false, false, false, false);
    const mark = { view, frame, fill: [0, 0, 0, 1] };
    drawInstBatch(sphereVao, spheres, mark);
    drawInstBatch(cylVao, cyls, mark);
    gl.colorMask(true, true, true, true);
    gl.stencilFunc(gl.NOTEQUAL, 1, 1);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    for (const [width, fill] of [[1.7, [0.09, 0.176, 0.306, 1]], [3.4, [1, 1, 1, 1]]]) {
      const swell = { view, frame, fill, grow: width / k };
      drawInstBatch(sphereVao, lined(spheres), swell);
      drawInstBatch(cylVao, lined(cyls), swell);
    }
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.STENCIL_TEST);
  }

  let last = null;
  let lastPartNames = [""];

  function paint(picking) {
    const { camera, shapes, selected, solo, ground, w = surface.clientWidth, h = surface.clientHeight } = last;
    const { yaw, pitch, zoom, dx, dy } = camera;
    const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch);
    if (!w || !h) return false;
    const k = Math.min(w, h) * zoom / 5.6;
    const pixel = Math.min(2, typeof devicePixelRatio === "number" ? devicePixelRatio : 1, Math.sqrt(2100000 / Math.max(1, w * h)));
    const rw = Math.round(w * pixel), rh = Math.round(h * pixel);
    if (surface.width !== rw || surface.height !== rh) {
      surface.width = rw; surface.height = rh;
    }
    const viewMat = [a, b * d, -b * c, 0, c, d, b, -a * d, a * c];
    const frameVec = [2 * k / w, 2 * k / h, 2 * dx / w, -2 * dy / h];
    const batches = buildBatches(shapes, selected, solo, picking);
    if (picking) lastPartNames = batches.partNames;

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    const pass = { view: viewMat, frame: frameVec, picking, screen: [rw, rh, k * pixel, batches.groundFaces.length ? 0.0018 : 0.0055] };
    if (!picking) {
      nearDepth(rw, rh, batches, viewMat, frameVec);
      // The lamp stays over the viewer's left shoulder as the model turns. Above a ground it is the
      // Sun, straight overhead, so that every shadow marks a horizontal position.
      const [L, U] = batches.groundFaces.length ? [[0, c, d], [1, 0, 0]] : [[-0.42, 0.715, 0.56], [0.8, 0, 0.6]];
      const V = [L[1] * U[2] - L[2] * U[1], L[2] * U[0] - L[0] * U[2], L[0] * U[1] - L[1] * U[0]];
      pass.lamp = [...U, ...V, ...L];
      const lampView = [0, 1, 2].flatMap(j => [U, V, L].map(axis => axis[0] * viewMat[3 * j] + axis[1] * viewMat[3 * j + 1] + axis[2] * viewMat[3 * j + 2]));
      lampDepth(1024, 1024, batches, lampView, [1 / LAMP_SPAN, 1 / LAMP_SPAN, 0, 0]);
    }
    gl.viewport(0, 0, rw, rh);
    gl.clearColor(0, 0, 0, picking ? 1 : 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

    // The ground never hides what stands on it, since markers are centered at ground level.
    gl.depthMask(false);
    if (ground) setGround(ground);
    drawFaceBatch(batches.groundFaces, pass);
    drawInstBatch(cylVao, batches.groundCyls, pass);
    gl.depthMask(true);

    // Pass 1: Opaque geometry writes hardware Z-buffer.
    drawOpaque(batches, pass);

    // Pass 2: Depth-sorted translucent membranes (premultiplied source-over, no depth writes).
    if (!picking) {
      const depthOf = p => d * p[1] + c * (a * p[2] - b * p[0]);
      batches.transItems.sort((u, v) => depthOf(u.mid) - depthOf(v.mid));
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      let i = 0;
      while (i < batches.transItems.length) {
        const mesh = batches.transItems[i].mesh;
        const run = [];
        while (i < batches.transItems.length && batches.transItems[i].mesh === mesh) run.push(batches.transItems[i++]);
        if (mesh === "sphere") {
          gl.enable(gl.CULL_FACE);
          gl.cullFace(gl.FRONT);
          drawInstBatch(sphereVao, run, pass);
          gl.cullFace(gl.BACK);
          drawInstBatch(sphereVao, run, pass);
          gl.disable(gl.CULL_FACE);
        } else if (mesh === "cyl") {
          drawInstBatch(cylVao, run, pass);
        } else {
          drawFaceBatch(run, pass);
        }
      }
      if (selected && !solo) drawOutline(batches, viewMat, frameVec, k);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
    return true;
  }

  // Non-antialiased offscreen ID buffer matching orbit.js so edges never blend part IDs.
  const idBuffer = gl.createFramebuffer();
  const idLayers = [
    [gl.COLOR_ATTACHMENT0, gl.RGBA8],
    [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]
  ].map(row => [...row, gl.createRenderbuffer()]);
  let idW = 0, idH = 0;

  function pick(x, y, touch) {
    if (!last || gl.isContextLost()) return undefined;
    const wCss = surface.clientWidth, hCss = surface.clientHeight;
    if (!wCss || !hCss || !surface.width || !surface.height) return undefined;
    const ratio = surface.width / wCss, r = Math.ceil((touch ? 18 : 8) * ratio);
    const px = Math.round(x * ratio), py = surface.height - 1 - Math.round(y * ratio);
    const l = Math.max(0, px - r), b = Math.max(0, py - r);
    const w = Math.min(surface.width - l, px + r + 1 - l), h = Math.min(surface.height - b, py + r + 1 - b);
    if (w <= 0 || h <= 0) return undefined;
    const pixels = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, idBuffer);
    if (idW !== surface.width || idH !== surface.height) {
      for (const [slot, format, layer] of idLayers) {
        gl.bindRenderbuffer(gl.RENDERBUFFER, layer);
        gl.renderbufferStorage(gl.RENDERBUFFER, format, surface.width, surface.height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, layer);
      }
      idW = surface.width; idH = surface.height;
    }
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(l, b, w, h);
    gl.disable(gl.DITHER);
    paint(true);
    gl.readPixels(l, b, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.enable(gl.DITHER);
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let nearest = r + 1, result;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const idx = 4 * (j * w + i);
      const id = pixels[idx] + (pixels[idx + 1] << 8);
      const dist = Math.hypot(l + i - px, b + j - py);
      if (id && lastPartNames[id] && dist < nearest) {
        nearest = dist;
        result = { id: lastPartNames[id], group: 0 };
      }
    }
    return result;
  }

  return {
    draw(state) {
      if (gl.isContextLost()) return false;
      last = state;
      return paint(false);
    },
    pick
  };
}
