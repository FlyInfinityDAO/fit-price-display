export const TABLE = Object.freeze({width:1000,height:500,minX:78,maxX:922,minY:78,maxY:422});
export const BALL_RADIUS = 10.5;
export const POCKET_RADIUS = 21;
export const BAULK_X = 180;
export const BAULK_Y = 250;
export const D_RADIUS = 62;
export const COLOR_VALUES = Object.freeze({yellow:2,green:3,brown:4,blue:5,pink:6,black:7});
export const COLOR_ORDER = Object.freeze(["yellow","green","brown","blue","pink","black"]);
export const COLOR_SPOTS = Object.freeze({
  yellow:Object.freeze({x:BAULK_X,y:335}),
  green:Object.freeze({x:BAULK_X,y:165}),
  brown:Object.freeze({x:BAULK_X,y:BAULK_Y}),
  blue:Object.freeze({x:500,y:250}),
  pink:Object.freeze({x:650,y:250}),
  black:Object.freeze({x:866,y:250})
});
export const POCKETS = Object.freeze([
  Object.freeze({id:0,name:"top-left",x:78,y:78}),
  Object.freeze({id:1,name:"top-middle",x:500,y:78}),
  Object.freeze({id:2,name:"top-right",x:922,y:78}),
  Object.freeze({id:3,name:"bottom-left",x:78,y:422}),
  Object.freeze({id:4,name:"bottom-middle",x:500,y:422}),
  Object.freeze({id:5,name:"bottom-right",x:922,y:422})
]);

const MAX_STEPS=1200, STEP=1/60, FRICTION=.9915, RAIL_RESTITUTION=.84;
const BALL_RESTITUTION=.965, STOP_SPEED=1.05, MAX_POWER_SPEED=760;
const OPEN_POINT_STEP=BALL_RADIUS*2.12;

function makeBall(id,type,color,x,y,value){
  return {id,type,color,value,x,y,vx:0,vy:0,potted:false};
}

export function createFrameState(frameNumber=1){
  const balls=[makeBall("cue","cue","white",132,BAULK_Y,0)];
  let redNumber=1;
  for(let row=0;row<5;row+=1){
    for(let column=0;column<=row;column+=1){
      balls.push(makeBall(
        "red-"+redNumber++,"red","red",
        695+row*BALL_RADIUS*2,
        BAULK_Y+(column-row/2)*BALL_RADIUS*2.04,1
      ));
    }
  }
  for(const color of COLOR_ORDER){
    const spot=COLOR_SPOTS[color];
    balls.push(makeBall(color,"color",color,spot.x,spot.y,COLOR_VALUES[color]));
  }
  return {
    version:1,status:"active",frameNumber,turn:0,
    players:["Player 1","Player 2"],scores:[0,0],balls,
    nextOn:"red",ballInHand:false,winner:null,draw:false,
    moveNumber:0,lastShot:null,createdAt:Date.now()
  };
}

export function cloneState(state){
  return {
    ...state,
    players:[...(state.players||["Player 1","Player 2"])],
    scores:[...(state.scores||[0,0])],
    balls:(state.balls||[]).map(ball=>({...ball})),
    lastShot:state.lastShot?{...state.lastShot,potted:[...(state.lastShot.potted||[])]}:null
  };
}

export function redsRemaining(state){
  return state.balls.filter(ball=>ball.type==="red"&&!ball.potted).length;
}

function isPositionFree(state,x,y,excludedId=null){
  const clearOfBalls=state.balls.every(ball=>ball.potted||ball.id===excludedId||
    Math.hypot(ball.x-x,ball.y-y)>=BALL_RADIUS*2.04);
  const clearOfPockets=POCKETS.every(pocket=>
    Math.hypot(pocket.x-x,pocket.y-y)>=POCKET_RADIUS+BALL_RADIUS);
  return clearOfBalls&&clearOfPockets;
}

export function canPlaceCueBall(state,x,y){
  if(!state?.ballInHand||!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(x<TABLE.minX+BALL_RADIUS||x>BAULK_X)return false;
  if(y<TABLE.minY+BALL_RADIUS||y>TABLE.maxY-BALL_RADIUS)return false;
  if(Math.hypot(x-BAULK_X,y-BAULK_Y)>D_RADIUS-BALL_RADIUS)return false;
  return isPositionFree(state,x,y,"cue");
}

export function placeCueBall(state,x,y){
  if(!canPlaceCueBall(state,x,y))return {ok:false,state};
  const next=cloneState(state),cue=next.balls.find(ball=>ball.id==="cue");
  if(!cue)return {ok:false,state};
  cue.x=x;cue.y=y;cue.vx=0;cue.vy=0;cue.potted=false;
  next.ballInHand=false;
  return {ok:true,state:next};
}

function stopBall(ball){ball.vx=0;ball.vy=0;}
function nearestPocket(x,y){
  let nearest=null,distance=Infinity;
  for(const pocket of POCKETS){
    const nextDistance=Math.hypot(pocket.x-x,pocket.y-y);
    if(nextDistance<distance){nearest=pocket;distance=nextDistance;}
  }
  return distance<=POCKET_RADIUS+BALL_RADIUS*.92?nearest:null;
}

function collide(a,b,onImpact=null){
  const dx=b.x-a.x,dy=b.y-a.y,minimumDistance=BALL_RADIUS*2;
  const distanceSquared=dx*dx+dy*dy;
  if(distanceSquared<=0||distanceSquared>=minimumDistance*minimumDistance)return false;
  const distance=Math.sqrt(distanceSquared),nx=dx/distance,ny=dy/distance;
  const overlap=minimumDistance-distance;
  a.x-=nx*overlap*.5;a.y-=ny*overlap*.5;
  b.x+=nx*overlap*.5;b.y+=ny*overlap*.5;
  const relativeSpeed=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
  if(relativeSpeed<0){
    if(typeof onImpact==="function")onImpact(-relativeSpeed);
    const impulse=-(1+BALL_RESTITUTION)*relativeSpeed*.5;
    a.vx-=impulse*nx;a.vy-=impulse*ny;
    b.vx+=impulse*nx;b.vy+=impulse*ny;
  }
  return true;
}

function snapshotBalls(balls){
  return balls.map(ball=>({
    id:ball.id,type:ball.type,color:ball.color,value:ball.value,
    x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy,potted:ball.potted
  }));
}

/** Deterministic fixed-step table physics. Spin and jump shots are not modelled. */
export function simulateShot(sourceState,action,options={}){
  const state=cloneState(sourceState),cue=state.balls.find(ball=>ball.id==="cue");
  const angle=Number(action?.angle),power=Number(action?.power);
  if(!cue||cue.potted||state.ballInHand||state.status!=="active"||
     !Number.isFinite(angle)||!Number.isFinite(power)||power<.05||power>1){
    return {ok:false,error:"The cue ball or shot parameters are invalid.",state};
  }
  cue.vx=Math.cos(angle)*MAX_POWER_SPEED*power;
  cue.vy=Math.sin(angle)*MAX_POWER_SPEED*power;
  let firstContact=null,cueScratch=false,ticks=0;
  const potted=[],frames=options.captureFrames?[snapshotBalls(state.balls)]:null;
  const events=options.captureFrames?[]:null;

  for(let step=0;step<MAX_STEPS;step+=1){
    let moving=false;ticks=step+1;
    for(const ball of state.balls){
      if(ball.potted)continue;
      ball.x+=ball.vx*STEP;ball.y+=ball.vy*STEP;
      const pocket=nearestPocket(ball.x,ball.y);
      if(pocket){
        if(events)events.push({step,type:"pocket",strength:Math.min(1,Math.hypot(ball.vx,ball.vy)/MAX_POWER_SPEED)});
        ball.potted=true;stopBall(ball);
        if(ball.id==="cue")cueScratch=true;
        else potted.push({id:ball.id,type:ball.type,color:ball.color,value:ball.value,pocket:pocket.id});
        continue;
      }
      const railSpeed=Math.hypot(ball.vx,ball.vy);
      let railHit=false;
      if(ball.x<TABLE.minX+BALL_RADIUS){
        ball.x=TABLE.minX+BALL_RADIUS;ball.vx=Math.abs(ball.vx)*RAIL_RESTITUTION;
      }else if(ball.x>TABLE.maxX-BALL_RADIUS){
        ball.x=TABLE.maxX-BALL_RADIUS;ball.vx=-Math.abs(ball.vx)*RAIL_RESTITUTION;
      }
      if(ball.y<TABLE.minY+BALL_RADIUS){
        ball.y=TABLE.minY+BALL_RADIUS;ball.vy=Math.abs(ball.vy)*RAIL_RESTITUTION;
      }else if(ball.y>TABLE.maxY-BALL_RADIUS){
        ball.y=TABLE.maxY-BALL_RADIUS;ball.vy=-Math.abs(ball.vy)*RAIL_RESTITUTION;
      }
      if(ball.x===TABLE.minX+BALL_RADIUS||ball.x===TABLE.maxX-BALL_RADIUS||
         ball.y===TABLE.minY+BALL_RADIUS||ball.y===TABLE.maxY-BALL_RADIUS){
        if(events)events.push({step,type:"rail",strength:Math.min(1,railSpeed/MAX_POWER_SPEED)});
      }
      ball.vx*=FRICTION;ball.vy*=FRICTION;
      if(Math.hypot(ball.vx,ball.vy)<STOP_SPEED)stopBall(ball);
      if(ball.vx!==0||ball.vy!==0)moving=true;
    }
    for(let i=0;i<state.balls.length;i+=1){
      const first=state.balls[i];if(first.potted)continue;
      for(let j=i+1;j<state.balls.length;j+=1){
        const second=state.balls[j];if(second.potted)continue;
        if(collide(first,second,impact=>{
          if(events)events.push({step,type:"ball",strength:Math.min(1,impact/MAX_POWER_SPEED)});
        })){
          if(firstContact===null&&(first.id==="cue"||second.id==="cue")){
            firstContact=first.id==="cue"?second.id:first.id;
          }
          moving=true;
        }
      }
    }
    if(frames&&(step%4===3||!moving))frames.push(snapshotBalls(state.balls));
    if(!moving)break;
  }
  return {ok:true,state,firstContact,cueScratch,potted,ticks,frames,events:events||[]};
}

function isColorOn(ball,nextOn,nominatedColor){
  if(ball.type!=="color")return false;
  return nextOn==="color"?ball.color===nominatedColor:ball.color===nextOn;
}
function ballOnValue(nextOn,nominatedColor){
  if(nextOn==="red")return 1;
  if(nextOn==="color")return COLOR_VALUES[nominatedColor]||7;
  return COLOR_VALUES[nextOn]||7;
}
function isOnBall(ball,nextOn,nominatedColor){
  if(!ball)return false;
  if(nextOn==="red")return ball.type==="red";
  return nextOn==="color"?isColorOn(ball,nextOn,nominatedColor):isColorOn(ball,nextOn,null);
}

function spotIsFree(state,x,y,excludedId){
  return state.balls.every(ball=>ball.potted||ball.id===excludedId||
    Math.hypot(ball.x-x,ball.y-y)>=BALL_RADIUS*2.04);
}
function nearestOpenSpot(state,origin,excludedId){
  for(let ring=1;ring<=30;ring+=1){
    const radius=ring*OPEN_POINT_STEP;
    for(let index=0;index<36;index+=1){
      const angle=index/36*Math.PI*2;
      const x=origin.x+Math.cos(angle)*radius,y=origin.y+Math.sin(angle)*radius;
      if(x<TABLE.minX+BALL_RADIUS||x>TABLE.maxX-BALL_RADIUS||
         y<TABLE.minY+BALL_RADIUS||y>TABLE.maxY-BALL_RADIUS)continue;
      if(spotIsFree(state,x,y,excludedId))return {x,y};
    }
  }
  return null;
}

/** Re-spots a colour on its own spot, then the highest-value free colour spot. */
export function respotColor(state,color){
  const ball=state.balls.find(item=>item.id===color),ownSpot=COLOR_SPOTS[color];
  if(!ball||!ownSpot)return false;
  let destination=null;
  if(spotIsFree(state,ownSpot.x,ownSpot.y,ball.id))destination=ownSpot;
  else{
    const alternatives=[...COLOR_ORDER].sort((a,b)=>COLOR_VALUES[b]-COLOR_VALUES[a]);
    for(const alternative of alternatives){
      const spot=COLOR_SPOTS[alternative];
      if(spotIsFree(state,spot.x,spot.y,ball.id)){destination=spot;break;}
    }
  }
  if(!destination)destination=nearestOpenSpot(state,ownSpot,ball.id);
  if(!destination)return false;
  ball.x=destination.x;ball.y=destination.y;ball.vx=0;ball.vy=0;ball.potted=false;
  return true;
}

function finishFrame(state){
  state.status="finished";
  if(state.scores[0]>state.scores[1])state.winner=0;
  else if(state.scores[1]>state.scores[0])state.winner=1;
  else{state.winner=null;state.draw=true;}
}
function foulPenalty(sourceState,shot,nextOn,nominatedColor,potted){
  const candidates=[4,ballOnValue(nextOn,nominatedColor)];
  const first=sourceState.balls.find(ball=>ball.id===shot.firstContact);
  if(first&&!isOnBall(first,nextOn,nominatedColor))candidates.push(first.value);
  for(const ball of potted)if(!isOnBall(ball,nextOn,nominatedColor))candidates.push(ball.value);
  return Math.max(...candidates);
}

/**
 * Applies red/colour alternation, re-spotting, clearance and foul penalties.
 * Free-ball nominations and referee "foul and a miss" adjudication are not included
 * in this local practice implementation.
 */
export function applyShotOutcome(sourceState,shot,shooterIndex,nominatedColor="blue"){
  if(!sourceState||sourceState.status!=="active"||!shot?.ok)
    throw new Error("A valid active frame and simulated shot are required.");
  if(shooterIndex!==sourceState.turn)throw new Error("It is not this player's turn.");

  const next=cloneState(shot.state),opponent=shooterIndex===0?1:0,nextOn=sourceState.nextOn;
  const potted=(shot.potted||[]).map(item=>({...item}));
  const redPots=potted.filter(ball=>ball.type==="red");
  const colorPots=potted.filter(ball=>ball.type==="color");
  const first=sourceState.balls.find(ball=>ball.id===shot.firstContact);
  const correctFirst=!!first&&isOnBall(first,nextOn,nominatedColor);
  const correctPots=potted.every(ball=>isOnBall(ball,nextOn,nominatedColor));
  const foul=!!shot.cueScratch||!correctFirst||!correctPots;

  if(foul){
    const penalty=foulPenalty(sourceState,shot,nextOn,nominatedColor,potted);
    next.scores[opponent]+=penalty;
    for(const ball of colorPots)respotColor(next,ball.color);
    if(nextOn==="red"&&redPots.length>0&&redsRemaining(next)===0)next.nextOn="color";
    else next.nextOn=nextOn;
    const cue=next.balls.find(ball=>ball.id==="cue");
    next.ballInHand=!!shot.cueScratch;
    if(shot.cueScratch&&cue){cue.potted=true;stopBall(cue);}
    next.turn=opponent;next.moveNumber+=1;
    next.lastShot={
      foul:true,penalty,shooter:shooterIndex,firstContact:shot.firstContact,
      potted:potted.map(ball=>ball.id),cueScratch:!!shot.cueScratch
    };
    return {state:next,foul:true,penalty,scored:0,message:"Foul. The opponent receives penalty points."};
  }

  let scored=0,continueTurn=false,scoreApplied=false;
  if(nextOn==="red"&&redPots.length>0){
    scored=redPots.length;next.nextOn="color";continueTurn=true;
  }else if(nextOn==="color"&&colorPots.length>0){
    scored=colorPots.reduce((sum,ball)=>sum+ball.value,0);
    for(const ball of colorPots)respotColor(next,ball.color);
    next.nextOn=redsRemaining(next)>0?"red":"yellow";
    continueTurn=true;
  }else if(COLOR_ORDER.includes(nextOn)&&colorPots.some(ball=>ball.color===nextOn)){
    const cleared=colorPots.find(ball=>ball.color===nextOn);
    scored=cleared.value;
    const index=COLOR_ORDER.indexOf(nextOn);
    if(index===COLOR_ORDER.length-1){
      next.scores[shooterIndex]+=scored;
      scoreApplied=true;
      finishFrame(next);
    }else{
      next.nextOn=COLOR_ORDER[index+1];continueTurn=true;
    }
  }

  if(!scoreApplied)next.scores[shooterIndex]+=scored;
  next.ballInHand=false;
  next.turn=next.status==="finished"?shooterIndex:continueTurn?shooterIndex:opponent;
  next.moveNumber+=1;
  next.lastShot={
    foul:false,scored,shooter:shooterIndex,firstContact:shot.firstContact,
    potted:potted.map(ball=>ball.id),cueScratch:false
  };
  return {state:next,foul:false,penalty:0,scored,message:scored>0?"A legal scoring shot.":"No ball potted. The turn passes."};
}

export function validateGame(state){
  if(!state||!Array.isArray(state.balls)||state.balls.length!==22)
    throw new Error("A standard snooker frame must contain 22 balls.");
  if(!Array.isArray(state.scores)||state.scores.length!==2||
     state.scores.some(score=>!Number.isFinite(score)||score<0))
    throw new Error("Invalid frame score.");
  if(![0,1].includes(state.turn))throw new Error("Invalid player turn.");
  if(!["red","color",...COLOR_ORDER].includes(state.nextOn))throw new Error("Invalid ball-on state.");
  if(state.balls.filter(ball=>ball.id==="cue").length!==1||
     state.balls.filter(ball=>ball.type==="red").length!==15||
     state.balls.filter(ball=>ball.type==="color").length!==6)
    throw new Error("Invalid snooker ball set.");
  return true;
}
