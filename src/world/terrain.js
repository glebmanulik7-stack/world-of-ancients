// Ландшафт и вода
WOA.createTerrain = function (scene) {
  const { height, noise, step } = WOA.noise;
  const size = WOA.config.worldSize;
  const geo = new THREE.PlaneGeometry(size, size, 160, 160);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const grass = new THREE.Color(0x4f7a3a), dry = new THREE.Color(0x8a8a47),
        rock = new THREE.Color(0x6f6b66), snow = new THREE.Color(0xe8eef2),
        sand = new THREE.Color(0xa8936a), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z);
    pos.setY(i, h);
    c.copy(grass).lerp(dry, noise(x / 17, z / 17));
    if (h < -1.2) c.copy(sand);
    c.lerp(rock, step(7, 14, h));
    c.lerp(snow, step(27, 34, h));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x2f6f8f, transparent: true, opacity: 0.78 }));
  water.position.y = -2;
  scene.add(ground, water);
};
