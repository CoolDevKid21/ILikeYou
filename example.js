// Smallest page using the Goma & Peach kit. Build: npx esbuild example.js --bundle --minify --format=esm --outfile=example.bundle.js
import * as T from 'three';
import {loadGomaPeach} from './goma-peach-kit.js';
const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.shadowMap.enabled=true;document.body.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xffe4ec);
const camera=new T.PerspectiveCamera(50,innerWidth/innerHeight,.1,50);camera.position.set(0,1.5,5.6);camera.lookAt(0,.5,0);
scene.add(new T.HemisphereLight(0xffffff,0xffe9f0,1.4));const sun=new T.DirectionalLight(0xffffff,1.8);sun.position.set(-3,6,4);sun.castShadow=true;scene.add(sun);
const floor=new T.Mesh(new T.CircleGeometry(20,48),new T.MeshStandardMaterial({color:0xfff4f7}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const kit=await loadGomaPeach({scene,camera});      // no asset files needed: the cats are built in code
kit.autoplay=true;                                   // or: kit.play('hug')
addEventListener('click',()=>kit.play('dance'));
const clock=new T.Clock();(function loop(){kit.step(clock.getDelta());renderer.render(scene,camera);requestAnimationFrame(loop)})();
