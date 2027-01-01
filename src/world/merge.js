// Объединяет неподвижные объекты с общим материалом: меньше вызовов отрисовки
(function () {
  // Склеивает массивы нескольких фигур в одну, номера вершин сдвигаются
  function concatGeometry(parts) {
    const position = [], normal = [], index = [];
    for (const p of parts) {
      const base = position.length / 3, count = p.position.length / 3;
      for (let i = 0; i < p.position.length; i++) { position.push(p.position[i]); normal.push(p.normal[i]); }
      if (p.index) for (let i = 0; i < p.index.length; i++) index.push(base + p.index[i]);
      else for (let i = 0; i < count; i++) index.push(base + i);
    }
    return { position, normal, index };
  }
  // Объекты группируются по материалу и участку карты, чтобы невидимое за спиной не рисовалось
  function mergeStatic(parent, meshes, cell = 40) {
    const groups = new Map();
    for (let n = 0; n < meshes.length; n++) {
      const m = meshes[n];
      const key = m.material.uuid + '|' + Math.floor(m.position.x / cell) + '|' + Math.floor(m.position.z / cell);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const data = concatGeometry(list.map(m => {
        m.updateMatrix();
        const g = m.geometry.clone().applyMatrix4(m.matrix);
        return { position: g.attributes.position.array, normal: g.attributes.normal.array, index: g.index && g.index.array };
      }));
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(data.position, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(data.normal, 3));
      geo.setIndex(data.index);
      const merged = new THREE.Mesh(geo, list[0].material);
      merged.castShadow = merged.receiveShadow = true;
      parent.add(merged);
      for (const m of list) { parent.remove(m); m.geometry.dispose(); }
    }
  }
  WOA.concatGeometry = concatGeometry;
  WOA.mergeStatic = mergeStatic;
})();
