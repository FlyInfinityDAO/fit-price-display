import {BALL_RADIUS,POCKET_RADIUS,POCKETS,TABLE} from "./snooker-engine.js";
const EPSILON=.0001,MAX_GUIDE_DISTANCE=TABLE.width+TABLE.height,BALL_RESTITUTION=.965;
function unit(vector){
  const length=Math.hypot(vector.x,vector.y);
  if(!Number.isFinite(length)||length<EPSILON)return null;
  return {x:vector.x/length,y:vector.y/length};
}
function rayCircle(origin,direction,center,radius){
  const ox=center.x-origin.x,oy=center.y-origin.y,c=ox*ox+oy*oy-radius*radius;
  if(c<=0)return 0;
  const projection=ox*direction.x+oy*direction.y;
  if(projection<=0)return null;
  const discriminant=projection*projection-c;
  if(discriminant<0)return null;
  const distance=projection-Math.sqrt(discriminant);
  return distance>=0?distance:null;
}
function nextEvent(origin,direction,balls,ignored){
  let nearest=null;
  const consider=event=>{
    if(!Number.isFinite(event.distance)||event.distance<0)return;
    if(!nearest||event.distance<nearest.distance)nearest=event;
  };
  const minX=TABLE.minX+BALL_RADIUS,maxX=TABLE.maxX-BALL_RADIUS;
  const minY=TABLE.minY+BALL_RADIUS,maxY=TABLE.maxY-BALL_RADIUS;
  const xd=direction.x>EPSILON?(maxX-origin.x)/direction.x:
    direction.x< -EPSILON?(minX-origin.x)/direction.x:Infinity;
  const yd=direction.y>EPSILON?(maxY-origin.y)/direction.y:
    direction.y< -EPSILON?(minY-origin.y)/direction.y:Infinity;
  const railDistance=Math.min(xd>=0?xd:Infinity,yd>=0?yd:Infinity);
  if(Number.isFinite(railDistance)){
    const axes=[];
    if(Math.abs(xd-railDistance)<.01)axes.push("x");
    if(Math.abs(yd-railDistance)<.01)axes.push("y");
    consider({type:"rail",distance:railDistance,axes});
  }
  for(const pocket of POCKETS){
    const distance=rayCircle(origin,direction,pocket,POCKET_RADIUS+BALL_RADIUS*.92);
    if(distance!==null)consider({type:"pocket",distance,pocket});
  }
  for(const ball of balls){
    if(ball.potted||ignored.has(ball.id))continue;
    const distance=rayCircle(origin,direction,ball,BALL_RADIUS*2);
    if(distance!==null)consider({type:"ball",distance,ball});
  }
  return nearest;
}
function trace({start,direction,balls,ignored,maxSegments,displayStart}){
  const segments=[];let origin={x:start.x,y:start.y},vector=unit(direction),event=null;
  if(!vector)return {segments,event,direction:null};
  for(let index=0;index<maxSegments;index+=1){
    event=nextEvent(origin,vector,balls,ignored);
    const distance=event?event.distance:MAX_GUIDE_DISTANCE;
    const end={x:origin.x+vector.x*distance,y:origin.y+vector.y*distance};
    const from=index===0&&displayStart?displayStart:{x:origin.x,y:origin.y};
    if(Math.hypot(end.x-from.x,end.y-from.y)>EPSILON)segments.push({from,to:end,type:event?.type||"limit"});
    if(!event||event.type!=="rail")break;
    if(event.axes.includes("x"))vector.x*=-1;
    if(event.axes.includes("y"))vector.y*=-1;
    origin={x:end.x+vector.x*.05,y:end.y+vector.y*.05};
  }
  return {segments,event,direction:vector};
}
export function traceAimPaths(state,angle){
  const balls=Array.isArray(state?.balls)?state.balls:[];
  const cue=balls.find(ball=>ball.id==="cue"&&!ball.potted);
  const empty={primary:[],objectBall:[],cueBall:[],firstContact:null};
  if(!cue||!Number.isFinite(Number(angle)))return empty;
  const direction={x:Math.cos(Number(angle)),y:Math.sin(Number(angle))};
  const primary=trace({
    start:cue,direction,balls,ignored:new Set(["cue"]),maxSegments:5,
    displayStart:{x:cue.x+direction.x*(BALL_RADIUS+5),y:cue.y+direction.y*(BALL_RADIUS+5)}
  });
  const hit=primary.event;
  if(!hit||hit.type!=="ball")return {...empty,primary:primary.segments};
  const impact=primary.segments.at(-1)?.to;
  if(!impact)return {...empty,primary:primary.segments};
  const normal=unit({x:hit.ball.x-impact.x,y:hit.ball.y-impact.y});
  if(!normal)return {...empty,primary:primary.segments};
  const actualDirection=primary.direction||direction;
  const approach=actualDirection.x*normal.x+actualDirection.y*normal.y;
  if(approach<=EPSILON)return {...empty,primary:primary.segments};
  const transfer=((1+BALL_RESTITUTION)/2)*approach;
  const ignored=new Set(["cue",hit.ball.id]);
  const objectTrace=trace({
    start:hit.ball,direction:normal,balls,ignored,maxSegments:4,
    displayStart:{x:hit.ball.x+normal.x*(BALL_RADIUS+4),y:hit.ball.y+normal.y*(BALL_RADIUS+4)}
  });
  const cueVelocity={
    x:actualDirection.x-normal.x*transfer,
    y:actualDirection.y-normal.y*transfer
  };
  const cueSpeed=Math.hypot(cueVelocity.x,cueVelocity.y);
  let cueAfter=[];
  if(cueSpeed>.075){
    const deflection={x:cueVelocity.x/cueSpeed,y:cueVelocity.y/cueSpeed};
    cueAfter=trace({
      start:impact,direction:deflection,balls,ignored,maxSegments:3,
      displayStart:{x:impact.x+deflection.x*(BALL_RADIUS+4),y:impact.y+deflection.y*(BALL_RADIUS+4)}
    }).segments;
  }
  return {
    primary:primary.segments,objectBall:objectTrace.segments,cueBall:cueAfter,
    firstContact:{ballId:hit.ball.id,point:impact}
  };
}