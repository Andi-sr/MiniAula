
import SequelizePackage from 'sequelize';
import sequelize from '../config/database.js';

const { DataTypes } = SequelizePackage;

const Intento = sequelize.define(
  'Intento',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    usuarioId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    cursoId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    leccionId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    numeroIntento: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    respuestas: {
      type: DataTypes.JSON,
      allowNull: false
    },
    nota: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false
    },
    aprobado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    fecha: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'intentos_cuestionario',
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['usuarioId', 'leccionId', 'numeroIntento'],
        name: 'intentos_usuario_leccion_numero_unique'
      },
      {
        fields: ['usuarioId', 'leccionId']
      }
    ]
  }
);

export default Intento;
