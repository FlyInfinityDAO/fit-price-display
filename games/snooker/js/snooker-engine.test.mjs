import test from "node:test";
import assert from "node:assert/strict";
import {
  createFrameState,cloneState,simulateShot,applyShotOutcome,
  canPlaceCueBall,placeCueBall,redsRemaining,respotColor,
  COLOR_ORDER,COLOR_SPOTS,COLOR_VALUES,BALL_RADIUS
} from "./snooker-engine.js";
import {displayPointToTable,getCanvasDimensions} from "./snooker-view.js";
import {traceAimPaths} from "./snooker-aim.js";

function potState(source,ids){
  const next=cloneState(source),potted=[];
  for(const id of ids){
    const ball=next.balls.find(item=>item.id===id);
    assert.ok(ball,"ball exists: "+id);ball.potted=true;
    potted.push({id:ball.id,type:ball.type,color:ball.color,value:ball.value});
  }
  return next;
}

test("a standard frame starts with one cue, fifteen reds and six colours",()=>{
  const state=createFrameState();
  assert.equal(state.balls.length,22);
  assert.equal(state.balls.filter(ball=>ball.type==="cue").length,1);
  assert.equal(state.balls.filter(ball=>ball.type==="red").length,15);
  assert.equal(state.balls.filter(ball=>ball.type==="color").length,6);
  assert.equal(redsRemaining(state),15);
  assert.deepEqual(COLOR_ORDER,["yellow","green","brown","blue","pink","black"]);
  assert.deepEqual(COLOR_VALUES,{yellow:2,green:3,brown:4,blue:5,pink:6,black:7});
});

test("colour spots and D are in valid table coordinates",()=>{
  const state=createFrameState();
  for(const color of COLOR_ORDER){
    const ball=state.balls.find(item=>item.id===color);
    assert.deepEqual({x:ball.x,y:ball.y},COLOR_SPOTS[color]);
  }
  assert.ok(state.balls.find(ball=>ball.id==="cue").x<180);
  assert.ok(BALL_RADIUS>0);
});

test("cue-ball placement is restricted to the D and clear positions",()=>{
  const state=createFrameState();state.ballInHand=true;
  const cue=state.balls.find(ball=>ball.id==="cue");cue.potted=true;
  assert.equal(canPlaceCueBall(state,135,250),true);
  assert.equal(canPlaceCueBall(state,245,250),false);
  assert.equal(canPlaceCueBall(state,200,250),false);
  assert.equal(canPlaceCueBall(state,140,180),false);
  const placed=placeCueBall(state,135,250);
  assert.equal(placed.ok,true);
  assert.equal(placed.state.ballInHand,false);
  assert.equal(placed.state.balls.find(ball=>ball.id==="cue").potted,false);
});

test("potting a red scores one point and makes a colour next",()=>{
  const state=createFrameState(),next=potState(state,["red-1"]);
  const outcome=applyShotOutcome(state,{
    ok:true,state:next,firstContact:"red-1",cueScratch:false,
    potted:[{id:"red-1",type:"red",color:"red",value:1}]
  },0,"blue");
  assert.equal(outcome.foul,false);
  assert.equal(outcome.scored,1);
  assert.equal(outcome.state.scores[0],1);
  assert.equal(outcome.state.nextOn,"color");
  assert.equal(outcome.state.turn,0);
  assert.equal(redsRemaining(outcome.state),14);
});

test("potting the nominated colour after a red scores and re-spots it",()=>{
  const state=createFrameState();state.nextOn="color";
  const next=potState(state,["blue"]);
  const outcome=applyShotOutcome(state,{
    ok:true,state:next,firstContact:"blue",cueScratch:false,
    potted:[{id:"blue",type:"color",color:"blue",value:5}]
  },0,"blue");
  assert.equal(outcome.foul,false);assert.equal(outcome.scored,5);
  assert.equal(outcome.state.scores[0],5);
  assert.equal(outcome.state.nextOn,"red");
  assert.equal(outcome.state.balls.find(ball=>ball.id==="blue").potted,false);
  assert.deepEqual({x:outcome.state.balls.find(ball=>ball.id==="blue").x,
    y:outcome.state.balls.find(ball=>ball.id==="blue").y},COLOR_SPOTS.blue);
});

test("a colour potted during a foul is re-spotted and the opponent gets seven points",()=>{
  const state=createFrameState(),next=potState(state,["red-1","black"]);
  const outcome=applyShotOutcome(state,{
    ok:true,state:next,firstContact:"red-1",cueScratch:false,
    potted:[
      {id:"red-1",type:"red",color:"red",value:1},
      {id:"black",type:"color",color:"black",value:7}
    ]
  },0,"blue");
  assert.equal(outcome.foul,true);assert.equal(outcome.penalty,7);
  assert.equal(outcome.state.scores[1],7);
  assert.equal(outcome.state.balls.find(ball=>ball.id==="red-1").potted,true);
  assert.equal(outcome.state.balls.find(ball=>ball.id==="black").potted,false);
  assert.equal(outcome.state.nextOn,"red");assert.equal(outcome.state.turn,1);
});

test("the last red potted during a foul leaves a colour on for the opponent",()=>{
  const state=createFrameState();
  for(const ball of state.balls)if(ball.type==="red"&&ball.id!=="red-15")ball.potted=true;
  const next=potState(state,["red-15"]);
  const outcome=applyShotOutcome(state,{
    ok:true,state:next,firstContact:"black",cueScratch:false,
    potted:[{id:"red-15",type:"red",color:"red",value:1}]
  },0,"blue");
  assert.equal(outcome.foul,true);
  assert.equal(outcome.penalty,7);
  assert.equal(outcome.state.scores[1],7);
  assert.equal(redsRemaining(outcome.state),0);
  assert.equal(outcome.state.nextOn,"color");
  assert.equal(outcome.state.turn,1);
});

test("a wrong first contact awards the higher object-ball value",()=>{
  const state=createFrameState(),next=potState(state,[]);
  const outcome=applyShotOutcome(state,{
    ok:true,state:next,firstContact:"black",cueScratch:false,potted:[]
  },0,"blue");
  assert.equal(outcome.foul,true);assert.equal(outcome.penalty,7);
  assert.equal(outcome.state.scores[1],7);assert.equal(outcome.state.turn,1);
});

test("the final colour sequence clears yellow through black",()=>{
  const state=createFrameState();state.nextOn="yellow";
  for(const red of state.balls.filter(ball=>ball.type==="red"))red.potted=true;
  const shotState=potState(state,["yellow"]);
  const outcome=applyShotOutcome(state,{
    ok:true,state:shotState,firstContact:"yellow",cueScratch:false,
    potted:[{id:"yellow",type:"color",color:"yellow",value:2}]
  },0,"yellow");
  assert.equal(outcome.foul,false);assert.equal(outcome.scored,2);
  assert.equal(outcome.state.nextOn,"green");
  assert.equal(outcome.state.balls.find(ball=>ball.id==="yellow").potted,true);
});

test("potting the final black adds its points before declaring the frame winner",()=>{
  const state=createFrameState();state.nextOn="black";state.scores=[20,10];
  for(const ball of state.balls){
    if(ball.type==="red"||(ball.type==="color"&&ball.color!=="black"))ball.potted=true;
  }
  const shotState=potState(state,["black"]);
  const outcome=applyShotOutcome(state,{
    ok:true,state:shotState,firstContact:"black",cueScratch:false,
    potted:[{id:"black",type:"color",color:"black",value:7}]
  },0,"black");
  assert.equal(outcome.state.status,"finished");
  assert.equal(outcome.state.winner,0);
  assert.equal(outcome.state.scores[0],27);
});

test("a colour respots at the next available colour spot when its own spot is occupied",()=>{
  const state=createFrameState();
  const blue=state.balls.find(ball=>ball.id==="blue");blue.potted=true;
  const green=state.balls.find(ball=>ball.id==="green");
  green.x=COLOR_SPOTS.blue.x;green.y=COLOR_SPOTS.blue.y;
  respotColor(state,"blue");
  assert.equal(blue.potted,false);
  assert.notDeepEqual({x:blue.x,y:blue.y},COLOR_SPOTS.blue);
});

test("shot simulation is deterministic and produces a captured animation",()=>{
  const state=createFrameState();
  const first=simulateShot(state,{angle:.04,power:.72},{captureFrames:true});
  const second=simulateShot(state,{angle:.04,power:.72});
  assert.equal(first.ok,true);assert.equal(second.ok,true);
  assert.deepEqual(first.state.balls,second.state.balls);
  assert.ok(first.ticks>0&&first.ticks<=1200);
  assert.ok(first.frames.length>1);
  assert.ok(Array.isArray(first.events));
  assert.ok(first.events.some(event=>event.type==="ball"),"The opening shot should capture ball-contact audio events.");
});

test("portrait canvas maps back to the landscape rules coordinates",()=>{
  assert.deepEqual(getCanvasDimensions(true),{width:500,height:1000});
  assert.deepEqual(getCanvasDimensions(false),{width:1000,height:500});
  assert.deepEqual(displayPointToTable(0,0,true),{x:0,y:500});
  assert.deepEqual(displayPointToTable(500,1000,true),{x:1000,y:0});
  assert.deepEqual(displayPointToTable(250,500,true),{x:500,y:250});
  assert.deepEqual(displayPointToTable(300,180,false),{x:300,y:180});
});

test("the aim preview extends to first contact and traces the target ball",()=>{
  const state=createFrameState();
  state.balls=[
    {...state.balls.find(ball=>ball.id==="cue"),x:200,y:250},
    {...state.balls.find(ball=>ball.id==="red-1"),x:400,y:250}
  ];
  const guide=traceAimPaths(state,0);
  assert.equal(guide.firstContact?.ballId,"red-1");
  assert.ok(guide.primary.length>0);
  assert.ok(guide.objectBall.length>0);
  assert.equal(guide.cueBall.length,0);
});
