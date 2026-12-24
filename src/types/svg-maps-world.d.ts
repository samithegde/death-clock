declare module "@svg-maps/world" {
  export type WorldMapData = {
    viewBox: string;
    locations: Array<{ id: string; name: string; path: string }>;
  };

  const worldMap: WorldMapData;
  export default worldMap;
}
