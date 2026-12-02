/**
 * 各慢病健康目标的食材自动剔除与限量规则。
 * 依据本地 5 轮核验的卫健委食养指南及 AASLD 实践指导（docs/research-handoff/health-ingredient-reference-r5.json）。
 * 仅做定性分级与剔除，不计算嘌呤/热量/克数。
 */

const GOAL_RULES_VERSION = 'goal-rules-v1';

const GOAL_NAMES = {
  uric: '降尿酸',
  glucose: '稳血糖',
  pressure: '控血压',
  lipids: '调血脂',
  weight: '管理体重',
  liver: '改善脂肪肝',
  general: '均衡饮食'
};

// 降尿酸严格模式额外自动剔除的畜禽鱼虾（标准模式下为限量降权，遵循指南去皮/瘦肉少量汆煮弃汤）
const STRICT_URIC_EXCLUDE = {
  chicken_breast: '严格降尿酸模式：暂不选用禽肉',
  chicken_leg: '严格降尿酸模式：暂不选用禽肉',
  pork_lean: '严格降尿酸模式：暂不选用畜肉',
  beef_lean: '严格降尿酸模式：暂不选用畜肉',
  lamb_lean: '严格降尿酸模式：暂不选用畜肉',
  fish_cod: '严格降尿酸模式：暂不选用水产',
  fish_bass: '严格降尿酸模式：暂不选用水产',
  shrimp: '严格降尿酸模式：暂不选用虾类'
};

const GOAL_FOOD_RULES = {
  uric: {
    exclude: {
      liver_pork: '动物内脏嘌呤极高，指南明确避免',
      liver_duck: '动物内脏嘌呤极高，指南明确避免',
      kidney: '动物内脏嘌呤极高，指南明确避免',
      soup_rich: '嘌呤易溶于汤，应避免喝浓肉汤',
      hotpot_soup: '火锅汤底嘌呤浓缩，应避免',
      oyster: '贝类高嘌呤，指南明确避免',
      scallop: '贝类高嘌呤，应避免',
      sardine: '较高嘌呤油性海鱼，痛风期不建议',
      anchovy: '高嘌呤鱼类，应避免',
      dried_fish: '脱水鱼干嘌呤高度浓缩',
      seaweed_dried: '干制海藻嘌呤浓缩',
      mushroom_dried: '干香菇嘌呤浓缩，不宜作主食材',
      beer: '酒精与嘌呤双重升高尿酸',
      liquor: '酒精代谢抑制尿酸排泄',
      sugary_drink: '含糖饮料果糖可诱发尿酸升高',
      juice: '游离果糖高，应吃完整水果',
      honey: '高果糖甜味来源，应避免',
      bbq: '烧烤卤味属指南不宜加工肉类',
      sausage: '香肠腊肉属指南不宜加工肉类'
    },
    limit: [
      'chicken_breast', 'chicken_leg', 'pork_lean', 'beef_lean',
      'lamb_lean', 'fish_cod', 'fish_bass', 'shrimp', 'tofu_soft'
    ],
    takeawayAvoid: '不用浓肉汤或骨汤底，不加动物内脏、贝类、海鲜干货、干香菇和含糖饮品'
  },
  glucose: {
    exclude: {
      beer: '饮酒增加血糖波动与低血糖风险',
      liquor: '饮酒不利控糖且易诱发低血糖',
      sugary_drink: '含糖饮料升糖极快，指南明确不喝',
      juice: '果汁缺乏纤维且升糖快，宜吃完整水果',
      honey: '高GI精制糖来源，不宜日常食用',
      congee_rice: '白粥熬煮易快速升糖，不建议常吃',
      lychee: '含糖量高，不利于血糖平稳',
      grape: '含糖量较高，控糖期不作优先推荐',
      bbq: '高脂高盐且酱料常含糖',
      sausage: '高脂高盐加工肉，不利代谢控制',
      hotpot_soup: '锅底与蘸料高油高盐常含糖'
    },
    limit: ['rice_white', 'noodle', 'sweet_potato', 'potato', 'banana'],
    takeawayAvoid: '不加额外糖和厚勾芡，不要含糖饮料、果汁、白粥和甜味酱汁'
  },
  pressure: {
    exclude: {
      bbq: '烧烤卤味属高钠加工食品',
      sausage: '香肠腊肉钠含量高，指南明确限制',
      dried_fish: '干制鱼干通常高盐高钠',
      anchovy: '加工鱼类通常高钠',
      seaweed_dried: '市售干紫菜常含隐性盐',
      soup_rich: '浓汤是常见隐性钠来源',
      hotpot_soup: '火锅锅底与蘸料钠含量极高',
      cheese: '多数奶酪钠含量偏高',
      beer: '饮酒不利于血压控制',
      liquor: '高度酒易引起血压波动',
      sugary_drink: '含糖饮料不利体重与血压管理',
      juice: '不作日常推荐，宜吃完整水果补钾'
    },
    limit: ['noodle', 'bread_whole', 'tofu_dry'],
    takeawayAvoid: '少盐少酱油蚝油，不要腌腊卤味、浓汤和咸味蘸料'
  },
  lipids: {
    exclude: {
      liver_pork: '动物内脏胆固醇高，指南建议严格限制',
      liver_duck: '动物内脏胆固醇高，指南建议严格限制',
      kidney: '动物内脏胆固醇高，指南建议严格限制',
      cheese: '饱和脂肪与胆固醇偏高',
      bbq: '烧烤卤味饱和脂肪与钠含量高',
      sausage: '香肠腊肉属高饱和脂肪加工肉',
      soup_rich: '浓肉汤含较多乳化脂肪',
      hotpot_soup: '火锅汤底饱和脂肪偏高',
      dried_fish: '干制鱼类胆固醇浓缩',
      anchovy: '加工鱼类油盐与胆固醇偏高',
      beer: '酒精易升高甘油三酯',
      liquor: '酒精易升高甘油三酯',
      sugary_drink: '高糖摄入易推高甘油三酯',
      juice: '游离糖高，不利甘油三酯控制',
      honey: '精制糖来源，不利甘油三酯控制'
    },
    limit: ['egg', 'pork_lean', 'shrimp', 'oyster', 'scallop'],
    takeawayAvoid: '少油不油炸，不用动物油和牛油锅底，不加动物内脏和腌腊加工肉'
  },
  weight: {
    exclude: {
      sugary_drink: '高添加糖高热量，减重期应避免',
      juice: '游离糖高且饱腹感弱，应避免',
      honey: '添加糖密度高，减重期不建议',
      beer: '酒精热量高，不利于体重管理',
      liquor: '酒精热量高，不利于体重管理',
      bbq: '高油高盐高能量，减重期应避免',
      sausage: '加工肉能量与脂肪密度高',
      soup_rich: '浓汤脂肪与热量密度较高',
      hotpot_soup: '火锅锅底油脂热量高',
      cheese: '能量与脂肪密度较高'
    },
    limit: ['walnut', 'almond', 'olive_oil'],
    takeawayAvoid: '少油少糖，不选油炸、浓汤、加工肉和含糖饮品'
  },
  liver: {
    exclude: {
      beer: '酒精加速肝损伤与纤维化，应避免',
      liquor: '酒精加速肝损伤与纤维化，应避免',
      sugary_drink: '过量果糖增加脂肪肝进展风险',
      juice: '游离果糖高，不利于脂肪肝改善',
      honey: '高果糖甜味，应避免',
      bbq: '高饱和脂肪与加工食品，不利肝脏代谢',
      sausage: '高饱和脂肪加工肉，应避免',
      soup_rich: '浓汤饱和脂肪较高',
      hotpot_soup: '锅底油脂偏高，不利肝脏代谢',
      cheese: '饱和脂肪偏高，不利脂肪肝控制'
    },
    limit: ['rice_white', 'noodle', 'congee_rice', 'congee_millet'],
    takeawayAvoid: '严格不配酒，不加含糖饮品、果汁和蜂蜜，少油少精制主食'
  }
};

function activeChronicGoals(profile = {}) {
  return (profile.goals || []).filter((g) => Object.hasOwn(GOAL_FOOD_RULES, g));
}

function goalFoodExclusion(foodId, profile = {}) {
  const goals = activeChronicGoals(profile);
  const hits = [];
  for (const goalId of goals) {
    const rule = GOAL_FOOD_RULES[goalId];
    if (Object.hasOwn(rule.exclude, foodId)) {
      hits.push({ goalId, goalName: GOAL_NAMES[goalId], reason: rule.exclude[foodId] });
    } else if (goalId === 'uric' && profile.strictUric && Object.hasOwn(STRICT_URIC_EXCLUDE, foodId)) {
      hits.push({ goalId: 'uric', goalName: '降尿酸（严格）', reason: STRICT_URIC_EXCLUDE[foodId] });
    }
  }
  if (!hits.length) return null;
  const first = hits[0];
  const goalNames = [...new Set(hits.map((h) => h.goalName))];
  return {
    goalId: first.goalId,
    goalName: goalNames.join(' / '),
    reason: first.reason,
    hits
  };
}

function goalFoodLimit(foodId, profile = {}) {
  if (goalFoodExclusion(foodId, profile)) return null;
  for (const goalId of activeChronicGoals(profile)) {
    if (GOAL_FOOD_RULES[goalId].limit.includes(foodId)) {
      return { goalId, goalName: GOAL_NAMES[goalId] };
    }
  }
  return null;
}

function excludedFoodMap(profile = {}, foodIds = null) {
  const ids = foodIds || [...new Set([
    ...Object.values(GOAL_FOOD_RULES).flatMap((r) => Object.keys(r.exclude)),
    ...Object.keys(STRICT_URIC_EXCLUDE)
  ])];
  const map = {};
  for (const id of ids) {
    const hit = goalFoodExclusion(id, profile);
    if (hit) map[id] = hit;
  }
  return map;
}

function goalTakeawayAvoidances(profile = {}) {
  const lines = [];
  for (const goalId of activeChronicGoals(profile)) {
    const line = GOAL_FOOD_RULES[goalId].takeawayAvoid;
    if (line && !lines.includes(line)) lines.push(line);
    if (goalId === 'uric' && profile.strictUric) {
      lines.push('严格降尿酸：不含畜禽鱼虾肉类，蛋白优先蛋、奶和豆制品');
    }
  }
  return lines;
}

module.exports = {
  GOAL_RULES_VERSION,
  GOAL_FOOD_RULES,
  STRICT_URIC_EXCLUDE,
  activeChronicGoals,
  goalFoodExclusion,
  goalFoodLimit,
  excludedFoodMap,
  goalTakeawayAvoidances
};
