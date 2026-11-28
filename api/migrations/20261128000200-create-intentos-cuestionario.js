
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('intentos_cuestionario', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      usuarioId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'usuarios',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      cursoId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'cursos',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      leccionId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'lecciones',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      numeroIntento: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      respuestas: {
        type: Sequelize.JSON,
        allowNull: false
      },
      nota: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: false
      },
      aprobado: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      fecha: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex(
      'intentos_cuestionario',
      ['usuarioId', 'leccionId', 'numeroIntento'],
      {
        unique: true,
        name: 'intentos_usuario_leccion_numero_unique'
      }
    );

    await queryInterface.addIndex(
      'intentos_cuestionario',
      ['usuarioId', 'leccionId'],
      {
        name: 'intentos_usuario_leccion_index'
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('intentos_cuestionario');
  }
};
