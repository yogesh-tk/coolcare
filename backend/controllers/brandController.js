const ACBrand = require('../models/ACBrand');
const ACModel = require('../models/ACModel');
const CatalogOption = require('../models/CatalogOption');

const getCatalogPublic = async (_req, res, next) => {
  try {
    const [brands, models, options] = await Promise.all([
      ACBrand.find({ isActive: true }).sort({ name: 1 }),
      ACModel.find({ isActive: true }).populate('brandId', 'name slug').sort({ modelName: 1 }),
      CatalogOption.find({ isActive: true }).sort({ name: 1 })
    ]);

    const acTypes = options.filter((o) => o.kind === 'acType');
    const acCapacities = options.filter((o) => o.kind === 'acCapacity');
    const serviceCategories = options.filter((o) => o.kind === 'serviceCategory');

    res.status(200).json({
      success: true,
      data: {
        brands,
        models,
        acTypes,
        acCapacities,
        serviceCategories
      }
    });
  } catch (err) {
    next(err);
  }
};

const getModelsByBrand = async (req, res, next) => {
  try {
    const models = await ACModel.find({ brandId: req.params.brandId, isActive: true }).sort({ modelName: 1 });
    res.status(200).json({ success: true, data: models });
  } catch (err) {
    next(err);
  }
};

const getAllBrandsAdmin = async (_req, res, next) => {
  try {
    const [brands, models, options] = await Promise.all([
      ACBrand.find().sort({ name: 1 }),
      ACModel.find().populate('brandId', 'name').sort({ modelName: 1 }),
      CatalogOption.find().sort({ kind: 1, name: 1 })
    ]);
    res.status(200).json({
      success: true,
      data: {
        brands,
        models,
        acTypes: options.filter((o) => o.kind === 'acType'),
        acCapacities: options.filter((o) => o.kind === 'acCapacity'),
        serviceCategories: options.filter((o) => o.kind === 'serviceCategory')
      }
    });
  } catch (err) {
    next(err);
  }
};

const createBrand = async (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Brand name is required.' });
    }
    const cleanName = String(name).trim();
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const brand = await ACBrand.create({
      name: cleanName,
      slug,
      description: String(description || '').trim(),
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });
    res.status(201).json({ success: true, message: 'AC Brand added.', data: brand });
  } catch (err) {
    next(err);
  }
};

const updateBrand = async (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;
    const brand = await ACBrand.findById(req.params.id);
    if (!brand) return res.status(404).json({ success: false, message: 'Brand not found.' });

    if (name) {
      brand.name = String(name).trim();
      brand.slug = brand.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }
    if (description !== undefined) brand.description = String(description).trim();
    if (typeof isActive === 'boolean') brand.isActive = isActive;
    await brand.save();
    res.status(200).json({ success: true, message: 'Brand updated.', data: brand });
  } catch (err) {
    next(err);
  }
};

const deleteBrand = async (req, res, next) => {
  try {
    const brand = await ACBrand.findById(req.params.id);
    if (!brand) return res.status(404).json({ success: false, message: 'Brand not found.' });
    await ACModel.deleteMany({ brandId: brand._id });
    await brand.deleteOne();
    res.status(200).json({ success: true, message: 'Brand and its models deleted.' });
  } catch (err) {
    next(err);
  }
};

const createModel = async (req, res, next) => {
  try {
    const { brandId, modelName, acType, capacities, isActive } = req.body;
    if (!brandId || !modelName || !acType) {
      return res.status(400).json({ success: false, message: 'Brand, model name, and AC type are required.' });
    }
    const brand = await ACBrand.findById(brandId);
    if (!brand) return res.status(404).json({ success: false, message: 'Selected brand does not exist.' });

    const model = await ACModel.create({
      brandId,
      modelName: String(modelName).trim(),
      acType: String(acType).trim(),
      capacities: Array.isArray(capacities) && capacities.length ? capacities : ['1 Ton', '1.5 Ton', '2 Ton'],
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });
    const populated = await ACModel.findById(model._id).populate('brandId', 'name');
    res.status(201).json({ success: true, message: 'AC Model added.', data: populated });
  } catch (err) {
    next(err);
  }
};

const updateModel = async (req, res, next) => {
  try {
    const { brandId, modelName, acType, capacities, isActive } = req.body;
    const model = await ACModel.findById(req.params.id);
    if (!model) return res.status(404).json({ success: false, message: 'Model not found.' });

    if (brandId) model.brandId = brandId;
    if (modelName) model.modelName = String(modelName).trim();
    if (acType) model.acType = String(acType).trim();
    if (Array.isArray(capacities)) model.capacities = capacities;
    if (typeof isActive === 'boolean') model.isActive = isActive;

    await model.save();
    const populated = await ACModel.findById(model._id).populate('brandId', 'name');
    res.status(200).json({ success: true, message: 'Model updated.', data: populated });
  } catch (err) {
    next(err);
  }
};

const deleteModel = async (req, res, next) => {
  try {
    const model = await ACModel.findByIdAndDelete(req.params.id);
    if (!model) return res.status(404).json({ success: false, message: 'Model not found.' });
    res.status(200).json({ success: true, message: 'Model deleted.' });
  } catch (err) {
    next(err);
  }
};

const createCatalogOption = async (req, res, next) => {
  try {
    const { kind, name, description } = req.body;
    if (!['acType', 'acCapacity', 'serviceCategory'].includes(kind) || !name) {
      return res.status(400).json({ success: false, message: 'Valid option kind and name are required.' });
    }
    const option = await CatalogOption.create({
      kind,
      name: String(name).trim(),
      description: String(description || '').trim(),
      isActive: true
    });
    res.status(201).json({ success: true, message: 'Catalog option added.', data: option });
  } catch (err) {
    next(err);
  }
};

const updateCatalogOption = async (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;
    const option = await CatalogOption.findById(req.params.id);
    if (!option) return res.status(404).json({ success: false, message: 'Option not found.' });
    if (name) option.name = String(name).trim();
    if (description !== undefined) option.description = String(description).trim();
    if (typeof isActive === 'boolean') option.isActive = isActive;
    await option.save();
    res.status(200).json({ success: true, message: 'Catalog option updated.', data: option });
  } catch (err) {
    next(err);
  }
};

const deleteCatalogOption = async (req, res, next) => {
  try {
    const option = await CatalogOption.findByIdAndDelete(req.params.id);
    if (!option) return res.status(404).json({ success: false, message: 'Option not found.' });
    res.status(200).json({ success: true, message: 'Catalog option deleted.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCatalogPublic,
  getModelsByBrand,
  getAllBrandsAdmin,
  createBrand,
  updateBrand,
  deleteBrand,
  createModel,
  updateModel,
  deleteModel,
  createCatalogOption,
  updateCatalogOption,
  deleteCatalogOption
};
