import { Vector3 } from "three";

export interface ModelProps {
  scale?: number | [number, number, number] | Vector3;
  position?: [number, number, number] | Vector3;
  rotationSpeed?: number;
}

export interface PlanetData {
  id: string;
  name: string;
  scientificName: string;
  type: string;
  distanceFromSun: string;
  diameter: string;
  orbitalPeriod: string;
  rotationPeriod: string;
  temperature: string;
  moons: number;
  description: string;
  fact: string;
}
