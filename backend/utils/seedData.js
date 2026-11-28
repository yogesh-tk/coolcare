require('dotenv').config();
const ACBrand = require('../models/ACBrand');
const ACModel = require('../models/ACModel');
const CatalogOption = require('../models/CatalogOption');

const INITIAL_BRANDS = [
  { name: 'LG', models: ['Dual Inverter Split 1.5T', 'AI+ Convertible 6-in-1 1.5T', 'Window Inverter 1.5T', 'Super Convertible 1T'] },
  { name: 'Samsung', models: ['WindFree Inverter Split 1.5T', 'Convertible 5-in-1 1.5T', 'Digital Inverter 2T', 'AR12CY3ZAWK 1T'] },
  { name: 'Daikin', models: ['MTKM50U Split 1.5T', 'GTKM35U Inverter 1T', 'FTKL50U Heavy Duty 1.5T', 'Cassette FCQF 2T'] },
  { name: 'Voltas', models: ['183V Vectra Elite 1.5T', '123V Vectra Platina 1T', '185V Vertis Window 1.5T', '243V Adjustable 2T'] },
  { name: 'Blue Star', models: ['IC318YNU Inverter 1.5T', 'IC512YNU Smart 1T', 'WFA318LN Window 1.5T', 'Verticool Tower 3T'] },
  { name: 'Panasonic', models: ['CS/CU-SU18ZKYWT Wi-Fi 1.5T', 'CS/CU-NU12ZKY5W 1T', 'CW-LN181YA Window 1.5T', 'Heavy Duty 2T'] },
  { name: 'Hitachi', models: ['RSRG318HEEA Kiyora 1.5T', 'Zunoh 5100f 1.5T', 'Kaze Plus Window 1.5T', 'Merai 3200S 1T'] },
  { name: 'Whirlpool', models: ['3D Cool Xtreme 1.5T', 'FlexiChill 4-in-1 1.5T', 'Magicoool Pro 1T', 'Supremo 2T'] },
  { name: 'Carrier', models: ['CAI18ER5R33F0 Ester Exi 1.5T', 'Flexicool HybridJet 1.5T', 'Estrella Window 1.5T', 'Duraedge 2T'] },
  { name: 'Haier', models: ['Kinouchi Pro Frost Self-Clean 1.5T', 'HSU18C-TFW3B 1.5T', 'CleanCool 1T', 'Heavy Duty 2T'] },
  { name: 'Godrej', models: ['Eon Vogue 5-in-1 1.5T', 'GIC 18TTC3-GVA 1.5T', 'AC 1T GIC 12', 'Window 1.5T WTC'] },
  { name: 'Lloyd', models: ['GLS18I5FWBEV Stylus 1.5T', 'GLS12I3FWSEL 1T', 'GLW18C3XWSEW Window 1.5T', 'Stellar 2T'] },
  { name: 'IFB', models: ['CI1832B223G1 FastCool 1.5T', 'CI1232B113G1 1T', 'Silver Plus 1.5T', 'Heavy Duty 2T'] },
  { name: 'Mitsubishi', models: ['MSY-GR18VF Heavy Duty 1.5T', 'MSY-JP13VF 1.1T', 'MSY-GR24VF 2T', 'Cassette SLZ-M50 1.5T'] },
  { name: 'O General', models: ['ASGA18BMTA Tropical 1.5T', 'ASGG18CGTA Inverter 1.5T', 'AXGA18FHTA Window 1.5T', 'ASGA24BMTA 2T'] }
];

const INITIAL_AC_TYPES = ['Split', 'Inverter Split', 'Window', 'Cassette', 'Tower', 'Central'];
const INITIAL_CAPACITIES = ['0.8 Ton', '1 Ton', '1.5 Ton', '2 Ton', '2.5 Ton', '3 Ton'];
const INITIAL_CATEGORIES = [
  'AC Not Cooling',
  'Water Leakage',
  'AC Not Turning On',
  'Compressor Issue',
  'Gas Leakage',
  'Unusual Noise',
  'Remote Not Working',
  'AC Installation',
  'General Maintenance'
];

const seedCatalogData = async () => {
  for (const item of INITIAL_BRANDS) {
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    let brand = await ACBrand.findOne({ slug });
    if (!brand) {
      brand = await ACBrand.create({ name: item.name, slug, isActive: true });
    }
    for (const modelName of item.models) {
      const acType = modelName.toLowerCase().includes('window')
        ? 'Window'
        : modelName.toLowerCase().includes('cassette')
          ? 'Cassette'
          : modelName.toLowerCase().includes('tower')
            ? 'Tower'
            : 'Split';
      const exists = await ACModel.findOne({ brandId: brand._id, modelName });
      if (!exists) {
        await ACModel.create({
          brandId: brand._id,
          modelName,
          acType,
          capacities: ['1 Ton', '1.5 Ton', '2 Ton'],
          isActive: true
        });
      }
    }
  }

  for (const name of INITIAL_AC_TYPES) {
    await CatalogOption.updateOne({ kind: 'acType', name }, { $setOnInsert: { kind: 'acType', name, isActive: true } }, { upsert: true });
  }
  for (const name of INITIAL_CAPACITIES) {
    await CatalogOption.updateOne({ kind: 'acCapacity', name }, { $setOnInsert: { kind: 'acCapacity', name, isActive: true } }, { upsert: true });
  }
  for (const name of INITIAL_CATEGORIES) {
    await CatalogOption.updateOne({ kind: 'serviceCategory', name }, { $setOnInsert: { kind: 'serviceCategory', name, isActive: true } }, { upsert: true });
  }
};

if (require.main === module) {
  const connectDB = require('../config/db');
  connectDB()
    .then(async () => {
      await seedCatalogData();
      console.log('Seeded AC brands, models, types, capacities, and service categories.');
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedCatalogData };
