import { Injectable, type PipeTransform } from '@nestjs/common';

/** Pipe genérico de NestJS que ejecuta un validador de entrada y devuelve el DTO tipado. */
@Injectable()
export class ValidarCuerpoPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly validar: (cuerpo: unknown) => T) {}

  transform(valor: unknown): T {
    return this.validar(valor);
  }
}
