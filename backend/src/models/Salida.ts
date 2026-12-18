import { Schema, model, Document } from 'mongoose';

export interface ISalida extends Document {
  nombre: string;
  estado: 'activa' | 'completada' | 'cancelada';
  dispositivos: Array<Record<string, any>>;
  nombres?: string[]; // 👈 Campo agregado en TypeScript (opcional)
  fecha: Date;
}

const SalidaSchema = new Schema<ISalida>(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre o motivo de la salida es obligatorio'],
      trim: true,
    },
    estado: {
      type: String,
      enum: ['activa', 'completada', 'cancelada'],
      default: 'activa',
    },
    dispositivos: [
      {
        type: Schema.Types.Mixed,
        required: true,
      },
    ],

    nombres: [
      {
        type: String,
        trim: true,
      },
    ],
    fecha: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

SalidaSchema.path('dispositivos').validate(function (val: any[]) {
  return Array.isArray(val) && val.length > 0;
}, 'Debe incluir al menos un dispositivo en la salida');

export const Salida = model<ISalida>('Salida', SalidaSchema);