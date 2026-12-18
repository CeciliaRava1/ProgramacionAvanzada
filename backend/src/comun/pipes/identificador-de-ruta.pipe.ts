import { Injectable, type PipeTransform } from '@nestjs/common';
import { leerIdentificadorDeRuta } from '../identificador-de-ruta.js';

/** Pipe de NestJS que transforma y valida un parámetro de ruta como entero positivo (INT UNSIGNED). */
@Injectable()
export class IdentificadorDeRutaPipe implements PipeTransform<unknown, number> {
  transform(valor: unknown): number {
    return leerIdentificadorDeRuta(valor);
  }
}
