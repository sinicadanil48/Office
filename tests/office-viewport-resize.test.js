const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

function resizeHarness() {
    const start = html.indexOf("const threeLogicalSize=");
    assert.notEqual(start, -1);
    const source = html.slice(start, html.indexOf("function iso(", start));
    const make = new Function("window", "devicePixelRatio", "THREE", "room", "threeCanvas", "threeRenderer", "hooks", `
        const $=()=>room,currentGridSize=()=>4;
        let threeWidth=0,threeHeight=0,threeCamera=null,threeCameraCacheKey="test";
        const measureOfficeSpace=()=>hooks.measure++,updateThreeCamera=()=>hooks.camera++;
        const requestThreeRender=()=>hooks.render++,draw=()=>hooks.draw++;
        ${source}
        return {resize,resizeThree,grid:()=>[W,H,cellW,cellH,originX,originY]};
    `);
    const hooks = {measure:0,camera:0,render:0,draw:0}, canvasWrites = [];
    const size = {width:390,height:844}, viewportWrites = [], setSizes = [];
    let width=300,height=150,logical=[390,844],ratio=1.75;
    const room = {
        get width(){return width;},set width(value){width=value;canvasWrites.push(value);},
        get height(){return height;},set height(value){height=value;canvasWrites.push(value);},
        getBoundingClientRect:()=>size,getContext:()=>({setTransform(){}}),
    };
    const threeCanvas = {
        width:Math.floor(logical[0]*ratio),height:Math.floor(logical[1]*ratio),
        get clientWidth(){return size.width;},get clientHeight(){return size.height;},
        getBoundingClientRect:()=>size,
    };
    const renderer = {
        getSize(v){v.x=logical[0];v.y=logical[1];return v;},getPixelRatio:()=>ratio,
        setViewport(...args){viewportWrites.push(args);},
        setSize(w,h,style){setSizes.push([w,h,style]);logical=[w,h];threeCanvas.width=Math.floor(w*ratio);threeCanvas.height=Math.floor(h*ratio);this.setViewport(0,0,w,h);},
    };
    const runtime=make({},3,{Vector2:class {},OrthographicCamera:class {}},room,threeCanvas,renderer,hooks);
    return { runtime,hooks,canvasWrites,viewportWrites,setSizes,size,threeCanvas,setRatio(value){ratio=value;} };
}

test("duplicate viewport sizes won't reset canvases but still update viewport, camera and draw", () => {
    const {runtime,hooks,canvasWrites,viewportWrites,setSizes}=resizeHarness();
    runtime.resize();
    runtime.resize();
    assert.deepEqual(setSizes, []);
    assert.deepEqual(canvasWrites,[780,1688]);
    assert.deepEqual(viewportWrites,[[0,0,390,844],[0,0,390,844]]);
    assert.deepEqual(hooks,{measure:2,camera:2,render:2,draw:2});
});
test("real dimensions, backing-size mismatch, DPR and explicit restoration still resize", () => {
    const t=resizeHarness();
    t.runtime.resize();
    t.size.height=704;t.runtime.resize();
    assert.deepEqual(t.runtime.grid(),[390,704,38,19,195,322]);
    t.threeCanvas.width=1;t.runtime.resizeThree();
    t.setRatio(1.5);t.runtime.resizeThree();t.runtime.resizeThree(true);
    assert.deepEqual(t.setSizes,Array.from({length:4},()=>[390,704,false]));
    assert.deepEqual(t.canvasWrites,[780,1688,780,1408]);
    assert.match(html,/webglcontextrestored[\s\S]*?resizeThree\(true\);requestThreeRender\(\)/);
    assert.match(html,/if\(!threeRenderer\)\{[\s\S]*?canvas\.width=width;canvas\.height=height;/);
});
