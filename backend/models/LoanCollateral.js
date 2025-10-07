const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const LoanCollateral = sequelize.define('LoanCollateral', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    loan_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'loan_applications',
        key: 'id'
      }
    },
    type: {
      type: DataTypes.ENUM('property', 'gold', 'shares', 'fd'),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    value: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false
    },
    documents: {
      type: DataTypes.JSON
    },
    status: {
      type: DataTypes.ENUM('Verified', 'Pending', 'Rejected'),
      defaultValue: 'Pending'
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      onUpdate: DataTypes.NOW
    }
  }, {
    tableName: 'loan_collateral',
    timestamps: true,
    underscored: false
  });

  return LoanCollateral;
};