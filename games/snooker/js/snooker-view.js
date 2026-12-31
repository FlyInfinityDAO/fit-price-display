export const TABLE_VIEW_WIDTH=1000;
export const TABLE_VIEW_HEIGHT=500;
export function getCanvasDimensions(portrait){
  return portrait?{width:TABLE_VIEW_HEIGHT,height:TABLE_VIEW_WIDTH}:
    {width:TABLE_VIEW_WIDTH,height:TABLE_VIEW_HEIGHT};
}
export function displayPointToTable(x,y,portrait=false){
  return portrait?{x:y,y:TABLE_VIEW_HEIGHT-x}:{x,y};
}