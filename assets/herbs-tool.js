'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

 // Common TCM alias & processing normalization rules (reference pre-check only)
 const ALIAS_MAP={
  '炙甘草':['甘草','炮制合并'],'生甘草':['甘草','炮制合并'],'粉甘草':['甘草','别名/品种'],'国老':['甘草','别名'],
  '生黄芪':['黄芪','炮制合并'],'炙黄芪':['黄芪','炮制合并'],'蜜黄芪':['黄芪','炮制合并'],'北芪':['黄芪','别名'],'绵黄芪':['黄芪','别名'],
  '炒白术':['白术','炮制合并'],'焦白术':['白术','炮制合并'],'生白术':['白术','炮制合并'],'土白术':['白术','炮制合并'],'麸炒白术':['白术','炮制合并'],
  '法半夏':['半夏','炮制合并'],'姜半夏':['半夏','炮制合并'],'清半夏':['半夏','炮制合并'],'制半夏':['半夏','炮制合并'],
  '云苓':['茯苓','别名'],'白茯苓':['茯苓','炮制/品种'],'赤茯苓':['茯苓','炮制/品种'],'茯苓块':['茯苓','炮制合并'],'茯苓皮':['茯苓','部位差异'],
  '广陈皮':['陈皮','产地前缀'],'新会皮':['陈皮','别名'],'橘皮':['陈皮','别名'],
  '炒白芍':['白芍','炮制合并'],'生白芍':['白芍','炮制合并'],'杭白芍':['白芍','产地前缀'],'酒白芍':['白芍','炮制合并'],
  '酒当归':['当归','炮制合并'],'全当归':['当归','部位差异'],'当归身':['当归','部位差异'],'当归尾':['当归','部位差异'],
  '醋柴胡':['柴胡','炮制合并'],'北柴胡':['柴胡','品种差异'],'软柴胡':['柴胡','品种差异'],
  '生地':['地黄','简称'],'生地黄':['地黄','炮制合并'],'鲜地黄':['地黄','炮制合并'],'干地黄':['地黄','炮制合并'],
  '熟地':['熟地黄','简称'],
  '双花':['金银花','别名'],'银花':['金银花','简称'],'忍冬花':['金银花','别名'],
  '元胡':['延胡索','别名'],'玄胡':['延胡索','别名'],'醋延胡索':['延胡索','炮制合并'],
  '仙灵脾':['淫羊藿','别名'],
  '川军':['大黄','别名'],'生大黄':['大黄','炮制合并'],'酒大黄':['大黄','炮制合并'],'熟大黄':['大黄','炮制合并'],'制大黄':['大黄','炮制合并'],
  '枣仁':['酸枣仁','简称'],'炒酸枣仁':['酸枣仁','炮制合并'],'炒枣仁':['酸枣仁','炮制合并'],
  '首乌':['何首乌','简称'],'制首乌':['何首乌','炮制合并'],'生首乌':['何首乌','炮制合并'],'制何首乌':['何首乌','炮制合并'],
  '姜厚朴':['厚朴','炮制合并'],'川朴':['厚朴','别名'],
  '盐杜仲':['杜仲','炮制合并'],'炒杜仲':['杜仲','炮制合并'],
  '麸炒枳壳':['枳壳','炮制合并'],'炒枳壳':['枳壳','炮制合并'],'炒枳实':['枳实','炮制合并'],
  '炒栀子':['栀子','炮制合并'],'焦栀子':['栀子','炮制合并'],'山栀子':['栀子','别名'],
  '生龙骨':['龙骨','炮制合并'],'煅龙骨':['龙骨','炮制合并'],'生牡蛎':['牡蛎','炮制合并'],'煅牡蛎':['牡蛎','炮制合并'],
  '焦山楂':['山楂','炮制合并'],'炒山楂':['山楂','炮制合并'],'生山楂':['山楂','炮制合并'],
  '炒麦芽':['麦芽','炮制合并'],'焦麦芽':['麦芽','炮制合并'],'炒谷芽':['谷芽','炮制合并'],'焦神曲':['神曲','炮制合并'],'炒神曲':['神曲','炮制合并'],
  '炒莱菔子':['莱菔子','炮制合并'],'炒薏苡仁':['薏苡仁','炮制合并'],'生薏苡仁':['薏苡仁','炮制合并'],'薏米':['薏苡仁','别名'],
  '坤草':['益母草','别名'],'茺蔚':['益母草','别名'],
  '川芎片':['川芎','炮制合并'],'抚芎':['川芎','别名'],
  '广木香':['木香','产地前缀'],'云木香':['木香','产地前缀'],'煨木香':['木香','炮制合并'],
  '怀牛膝':['牛膝','产地前缀'],'川牛膝':['川牛膝','品种提示'],
  '酒黄芩':['黄芩','炮制合并'],'炒黄芩':['黄芩','炮制合并'],'枯芩':['黄芩','部位差异'],
  '酒黄连':['黄连','炮制合并'],'姜黄连':['黄连','炮制合并'],'川连':['黄连','别名'],
  '盐黄柏':['黄柏','炮制合并'],'关黄柏':['黄柏','品种差异'],'川黄柏':['黄柏','产地前缀'],
  '蜜麻黄':['麻黄','炮制合并'],'炙麻黄':['麻黄','炮制合并'],'生麻黄':['麻黄','炮制合并'],
  '蜜百部':['百部','炮制合并'],'蜜款冬花':['款冬花','炮制合并'],'蜜紫菀':['紫菀','炮制合并'],'炙紫菀':['紫菀','炮制合并'],
  '炒苦杏仁':['苦杏仁','炮制合并'],'杏仁':['苦杏仁','简称'],'燀苦杏仁':['苦杏仁','炮制合并'],
  '炒苍术':['苍术','炮制合并'],'麸炒苍术':['苍术','炮制合并'],
  '醋香附':['香附','炮制合并'],'制香附':['香附','炮制合并'],
  '醋郁金':['郁金','炮制合并'],'川郁金':['郁金','产地前缀'],
  '醋莪术':['莪术','炮制合并'],'醋三棱':['三棱','炮制合并'],
  '炒川楝子':['川楝子','炮制合并'],'盐知母':['知母','炮制合并'],'盐泽泻':['泽泻','炮制合并'],'盐车前子':['车前子','炮制合并'],
  '盐补骨脂':['补骨脂','炮制合并'],'盐巴戟天':['巴戟天','炮制合并'],'酒萸肉':['山茱萸','炮制合并'],'山萸肉':['山茱萸','别名'],'枣皮':['山茱萸','别名'],
  '醋五味子':['五味子','炮制合并'],'北五味子':['五味子','品种差异'],
  '制远志':['远志','炮制合并'],'蜜远志':['远志','炮制合并'],'炙远志':['远志','炮制合并'],
  '炒白扁豆':['白扁豆','炮制合并'],'酒丹参':['丹参','炮制合并'],'醋鸡内金':['鸡内金','炮制合并'],'炒鸡内金':['鸡内金','炮制合并'],
  '淡附片':['附子','炮制合并'],'黑顺片':['附子','炮制合并'],'制附子':['附子','炮制合并'],'熟附子':['附子','炮制合并'],
  '炮姜':['干姜','炮制差异'],'生姜皮':['生姜','部位差异'],
  '枸杞':['枸杞子','简称'],'杞子':['枸杞子','简称'],'川贝':['川贝母','简称'],'浙贝':['浙贝母','简称'],
  '瓜蒌皮':['瓜蒌','部位差异'],'全瓜蒌':['瓜蒌','部位差异'],'瓜蒌仁':['瓜蒌','部位差异'],
  '粉葛':['葛根','品种差异'],'柴葛':['葛根','品种差异'],
  '红花片':['红花','炮制合并'],'川红花':['红花','产地前缀'],
  '赤芍药':['赤芍','别名'],'丹皮':['牡丹皮','简称'],'粉丹皮':['牡丹皮','简称'],
  '夏枯球':['夏枯草','别名'],'蒲公英草':['蒲公英','别名'],'二丑':['牵牛子','别名']
 };

 // Built-in quick dictionary of ~165 high-frequency TCM herbs: [四气, 五味(逗号隔), 归经(逗号隔)]
 const DICT={
  '甘草':['平','甘','心,肺,脾,胃'],'黄芪':['微温','甘','肺,脾'],'白术':['温','苦,甘','脾,胃'],'茯苓':['平','甘,淡','心,肺,脾,肾'],
  '当归':['温','甘,辛','肝,心,脾'],'川芎':['温','辛','肝,胆,心包'],'白芍':['微寒','苦,酸','肝,脾'],'熟地黄':['微温','甘','肝,肾'],
  '地黄':['寒','甘','心,肝,肾'],'党参':['平','甘','脾,肺'],'人参':['微温','甘,微苦','脾,肺,心,肾'],'陈皮':['温','苦,辛','肺,脾'],
  '半夏':['温','辛','脾,胃,肺'],'柴胡':['微寒','辛,苦','肝,胆,肺'],'黄芩':['寒','苦','肺,胆,脾,大肠,小肠'],'黄连':['寒','苦','心,脾,胃,肝,胆,大肠'],
  '黄柏':['寒','苦','肾,膀胱'],'丹参':['微寒','苦','心,肝'],'红花':['温','辛','心,肝'],'桃仁':['平','苦,甘','心,肝,大肠'],
  '赤芍':['微寒','苦','肝'],'牡丹皮':['微寒','苦,辛','心,肝,肾'],'桂枝':['温','辛,甘','心,肺,膀胱'],'肉桂':['大热','辛,甘','肾,脾,心,肝'],
  '干姜':['热','辛','脾,胃,肾,心,肺'],'生姜':['微温','辛','肺,脾,胃'],'附子':['大热','辛,甘','心,肾,脾'],'细辛':['温','辛','心,肺,肾'],
  '麻黄':['温','辛,微苦','肺,膀胱'],'苦杏仁':['微温','苦','肺,大肠'],'桔梗':['平','苦,辛','肺'],'紫苏叶':['温','辛','肺,脾'],
  '防风':['微温','辛,甘','膀胱,肝,脾'],'荆芥':['微温','辛','肺,肝'],'羌活':['温','辛,苦','膀胱,肾'],'独活':['微温','辛,苦','肾,膀胱'],
  '白芷':['温','辛','胃,大肠,肺'],'薄荷':['凉','辛','肺,肝'],'桑叶':['寒','甘,苦','肺,肝'],'菊花':['微寒','甘,苦','肺,肝'],
  '葛根':['凉','甘,辛','脾,胃,肺'],'升麻':['微寒','辛,微甘','肺,脾,胃,大肠'],'牛蒡子':['寒','辛,苦','肺,胃'],'蝉蜕':['寒','甘','肺,肝'],
  '金银花':['寒','甘','肺,心,胃'],'连翘':['微寒','苦','肺,心,小肠'],'蒲公英':['寒','苦,甘','肝,胃'],'板蓝根':['寒','苦','心,胃'],
  '大青叶':['寒','苦','心,胃'],'鱼腥草':['微寒','辛','肺'],'白花蛇舌草':['寒','微苦,甘','胃,大肠,小肠'],'半枝莲':['寒','辛,苦','肺,肝,肾'],
  '栀子':['寒','苦','心,肺,三焦'],'知母':['寒','苦,甘','肺,胃,肾'],'石膏':['大寒','甘,辛','肺,胃'],'玄参':['微寒','甘,苦,咸','肺,胃,肾'],
  '夏枯草':['寒','辛,苦','肝,胆'],'天花粉':['微寒','甘,微苦','肺,胃'],'芦根':['寒','甘','肺,胃'],'淡竹叶':['寒','甘,淡','心,胃,小肠'],
  '大黄':['寒','苦','脾,胃,大肠,肝,心包'],'芒硝':['寒','咸,苦','胃,大肠'],'火麻仁':['平','甘','脾,胃,大肠'],
  '苍术':['温','辛,苦','脾,胃,肝'],'厚朴':['温','苦,辛','脾,胃,肺,大肠'],'藿香':['微温','辛','脾,胃,肺'],'佩兰':['平','辛','脾,胃,肺'],
  '砂仁':['温','辛','脾,胃,肾'],'白豆蔻':['温','辛','肺,脾,胃'],'草果':['温','辛','脾,胃'],
  '泽泻':['寒','甘,淡','肾,膀胱'],'猪苓':['平','甘,淡','肾,膀胱'],'薏苡仁':['凉','甘,淡','脾,胃,肺'],'车前子':['寒','甘','肝,肾,肺,小肠'],
  '滑石':['寒','甘,淡','膀胱,肺,胃'],'茵陈':['微寒','苦,辛','脾,胃,肝,胆'],'金钱草':['微寒','甘,咸','肝,胆,肾,膀胱'],'木通':['寒','苦','心,小肠,膀胱'],
  '木香':['温','辛,苦','脾,胃,大肠,三焦,胆'],'香附':['平','辛,微苦,微甘','肝,脾,三焦'],'枳实':['微寒','苦,辛,酸','脾,胃'],'枳壳':['微寒','苦,辛,酸','脾,胃'],
  '青皮':['温','苦,辛','肝,胆,胃'],'佛手':['温','辛,苦,酸','肝,脾,胃,肺'],'乌药':['温','辛','肺,脾,肾,膀胱'],'沉香':['微温','辛,苦','脾,胃,肾'],
  '川楝子':['寒','苦','肝,小肠,膀胱'],'薤白':['温','辛,苦','心,肺,胃,大肠'],
  '山楂':['微温','酸,甘','脾,胃,肝'],'神曲':['温','甘,辛','脾,胃'],'麦芽':['平','甘','脾,胃'],'谷芽':['温','甘','脾,胃'],
  '莱菔子':['平','辛,甘','肺,脾,胃'],'鸡内金':['平','甘','脾,胃,小肠,膀胱'],
  '郁金':['寒','辛,苦','肝,心,肺'],'延胡索':['温','辛,苦','肝,脾'],'姜黄':['温','辛,苦','脾,肝'],'乳香':['温','辛,苦','心,肝,脾'],
  '没药':['平','辛,苦','心,肝,脾'],'三棱':['平','辛,苦','肝,脾'],'莪术':['温','辛,苦','肝,脾'],'益母草':['微寒','苦,辛','肝,心包,膀胱'],
  '牛膝':['平','苦,甘,酸','肝,肾'],'川牛膝':['平','甘,微苦','肝,肾'],'鸡血藤':['温','苦,甘','肝,肾'],'水蛭':['平','咸,苦','肝'],
  '土鳖虫':['寒','咸','肝'],'地龙':['寒','咸','肝,脾,膀胱'],'三七':['温','甘,微苦','肝,胃'],'茜草':['寒','苦','肝'],
  '蒲黄':['平','甘','肝,心包'],'白及':['微寒','苦,甘,涩','肺,肝,胃'],'仙鹤草':['平','苦,涩','心,肝'],'艾叶':['温','辛,苦','肝,脾,肾'],
  '瓜蒌':['寒','甘,微苦','肺,胃,大肠'],'川贝母':['微寒','苦,甘','肺,心'],'浙贝母':['寒','苦','肺,心'],'前胡':['微寒','苦,辛','肺'],
  '竹茹':['微寒','甘','肺,胃,心,胆'],'天南星':['温','苦,辛','肺,肝,脾'],'白芥子':['温','辛','肺'],'旋覆花':['微温','苦,辛,咸','肺,脾,胃,大肠'],
  '百部':['微温','甘,苦','肺'],'紫菀':['温','辛,苦','肺'],'款冬花':['温','辛,微苦','肺'],'苏子':['温','辛','肺'],
  '桑白皮':['寒','甘','肺'],'葶苈子':['大寒','辛,苦','肺,膀胱'],'枇杷叶':['微寒','苦','肺,胃'],
  '酸枣仁':['平','甘,酸','肝,胆,心'],'柏子仁':['平','甘','心,肾,大肠'],'远志':['温','苦,辛','心,肾,肺'],'合欢皮':['平','甘','心,肝,肺'],
  '首乌藤':['平','甘','心,肝'],'龙骨':['平','甘,涩','心,肝,肾'],'牡蛎':['微寒','咸','肝,胆,肾'],'珍珠母':['寒','咸','肝,心'],
  '天麻':['平','甘','肝'],'钩藤':['凉','甘','肝,心包'],'石决明':['寒','咸','肝'],'白蒺藜':['平','辛,苦','肝'],
  '僵蚕':['平','咸,辛','肝,肺,胃'],'全蝎':['平','辛','肝'],'蜈蚣':['温','辛','肝'],'石菖蒲':['温','辛,苦','心,胃'],
  '山药':['平','甘','脾,肺,肾'],'白扁豆':['微温','甘','脾,胃'],'大枣':['温','甘','脾,胃,心'],'太子参':['平','甘,微苦','脾,肺'],
  '西洋参':['凉','甘,微苦','心,肺,肾'],'麦冬':['微寒','甘,微苦','心,肺,胃'],'天冬':['寒','甘,苦','肺,肾'],'北沙参':['微寒','甘,微苦','肺,胃'],
  '南沙参':['微寒','甘','肺,胃'],'玉竹':['微寒','甘','肺,胃'],'百合':['寒','甘','心,肺'],'石斛':['微寒','甘','胃,肾'],
  '枸杞子':['平','甘','肝,肾'],'女贞子':['凉','甘,苦','肝,肾'],'墨旱莲':['寒','甘,酸','肝,肾'],'龟甲':['微寒','咸,甘','肝,肾,心'],
  '鳖甲':['微寒','咸','肝,肾'],'阿胶':['平','甘','肺,肝,肾'],'何首乌':['微温','苦,甘,涩','肝,心,肾'],'龙眼肉':['温','甘','心,脾'],
  '淫羊藿':['温','辛,甘','肝,肾'],'杜仲':['温','甘','肝,肾'],'续断':['微温','苦,辛','肝,肾'],'补骨脂':['温','辛,苦','肾,脾'],
  '巴戟天':['微温','甘,辛','肾,肝'],'肉苁蓉':['温','甘,咸','肾,大肠'],'菟丝子':['平','辛,甘','肝,肾,脾'],'桑寄生':['平','苦,甘','肝,肾'],
  '益智仁':['温','辛','脾,肾'],'骨碎补':['温','苦','肝,肾'],'鹿角胶':['温','甘,咸','肾,肝'],
  '山茱萸':['微温','酸,涩','肝,肾'],'五味子':['温','酸,甘','肺,心,肾'],'乌梅':['平','酸,涩','肝,脾,肺,大肠'],'莲子':['平','甘,涩','脾,肾,心'],
  '芡实':['平','甘,涩','脾,肾'],'浮小麦':['凉','甘','心'],'金樱子':['平','酸,甘,涩','肾,膀胱,大肠'],
  '秦艽':['平','辛,苦','胃,肝,胆'],'威灵仙':['温','辛,咸','膀胱'],'木瓜':['温','酸','肝,脾'],'防己':['寒','苦','膀胱,肺'],
  '桑枝':['平','微苦','肝'],'络石藤':['微寒','苦','心,肝,肾'],'伸筋草':['温','微苦,辛','肝,脾,肾'],'透骨草':['温','辛','肝,肾'],
  '吴茱萸':['热','辛,苦','肝,脾,胃,肾'],'小茴香':['温','辛','肝,肾,脾,胃'],'高良姜':['热','辛','脾,胃'],'花椒':['温','辛','脾,胃,肾'],
  '苦参':['寒','苦','心,肝,胃,大肠,膀胱'],'白鲜皮':['寒','苦','脾,胃,膀胱'],'地肤子':['寒','辛,苦','肾,膀胱'],'蛇床子':['温','辛,苦','肾'],
  '青蒿':['寒','苦,辛','肝,胆'],'地骨皮':['寒','甘','肺,肝,肾'],'银柴胡':['微寒','甘','肝,胃'],'白薇':['寒','苦,咸','胃,肝,肾']
 };

 const PALETTES={
  teal:['#0c7c69','#229b87','#47b7a1','#75cfc0','#3b6ea5','#e07a5f'],
  npg:['#E64B35','#4DBBD5','#00A087','#3C5488','#F39B7F','#8491B4'],
  lancet:['#00468B','#ED0000','#42B540','#0099B4','#925E9F','#FDAF91'],
  nature:['#239477','#DE6F26','#7669AB','#E7AB25','#65A3D6','#9B4D74']
 };

 let state=null,activeTab='freq';

 function makeSample(){
  let seed=20261225;
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const pick=(arr,p)=>arr.filter(()=>rnd()<p);
  const clusters=[
   [['生黄芪30g','黄芪20g'],['炒白术15g','白术12g'],['云苓15g','茯苓15g'],['炙甘草6g','生甘草6g'],['党参15g'],['广陈皮10g','陈皮10g'],['法半夏9g']],
   [['丹参15g'],['川芎10g'],['酒当归10g','当归10g'],['赤芍12g'],['桃仁10g'],['红花6g'],['地龙10g']],
   [['柴胡10g','醋柴胡10g'],['炒白芍15g','白芍12g'],['醋香附10g'],['郁金10g'],['炒枳壳10g'],['元胡10g']],
   [['熟地15g','熟地黄15g'],['山药15g'],['山萸肉12g'],['丹皮10g'],['泽泻10g'],['枸杞12g'],['盐杜仲12g']],
   [['双花15g','金银花15g'],['连翘12g'],['酒黄芩10g','黄芩10g'],['苦杏仁10g'],['桔梗10g'],['浙贝12g']]
  ];
  const extras=['麦冬12g','五味子6g','桂枝9g','炒山楂15g','鸡内金10g','炒莱菔子10g','炒栀子9g','川军6g','仙灵脾12g','夏枯草12g','薄荷6g','葛根15g','三七6g','炒酸枣仁15g','远志9g','砂仁6g','姜厚朴9g'];
  const lines=[];
  for(let i=0;i<80;i++){
   const main=clusters[i%clusters.length],sub=clusters[(i+1+(i%3))%clusters.length];
   const rx=[];
   main.forEach(opts=>{if(rnd()<0.78)rx.push(opts[Math.floor(rnd()*opts.length)])});
   sub.forEach(opts=>{if(rnd()<0.34)rx.push(opts[Math.floor(rnd()*opts.length)])});
   pick(extras,0.14).forEach(x=>rx.push(x));
   if(rnd()<0.62)rx.push(rnd()<0.55?'炙甘草6g':'甘草6g');
   if(i%11===0&&rx.length)rx.push(rx[0]);
   if(rx.length<4)rx.push('生黄芪30g','炒白术15g','云苓15g','炙甘草6g');
   lines.push(rx.join(' '))
  }
  return lines.join('\n')
 }

 function cleanToken(raw,opts){
  let s=raw.trim().replace(/^[\d.、)）\-—\s]+/,'').replace(/[。！？()（）\[\]【】]/g,'').trim();
  if(!s)return null;
  let strippedDose=false;
  if(opts.dose){
   const next=s.replace(/\s*\d+(?:\.\d+)?\s*(?:g|克|mg|毫克|ml|毫升|两|钱|分|枚|片|根|条|只|粒|朵|包|袋)?$/i,'').trim();
   if(next&&next!==s){s=next;strippedDose=true}
  }
  if(!s||/^\d+(?:\.\d+)?$/.test(s))return null;
  let canonical=s,reason=strippedDose?'剥离剂量':'';
  if(opts.alias&&Object.hasOwn(ALIAS_MAP,s)){
   canonical=ALIAS_MAP[s][0];
   reason=strippedDose?ALIAS_MAP[s][1]+' + 剥离剂量':ALIAS_MAP[s][1]
  }
  return {raw:raw.trim(),norm:canonical,changed:canonical!==raw.trim(),reason}
 }

 function parsePrescriptions(text,opts){
  const lines=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n').map(l=>l.trim()).filter(Boolean);
  if(!lines.length)throw Error('请先输入或上传处方内容');
  const firstCols=lines[0].split(/[\t,]/).map(s=>s.trim());
  const isTwoCol=firstCols.length>=2&&/(?:处方|编号|方号|id|case|rx)/i.test(firstCols[0])&&/(?:药|herb|drug|中药|成分)/i.test(firstCols[1]);
  const rawRx=[];
  if(isTwoCol){
   const map=new Map();
   for(let i=1;i<lines.length;i++){
    const cols=lines[i].split(/[\t,]/).map(s=>s.trim());
    if(cols.length<2||!cols[0]||!cols[1])continue;
    if(!map.has(cols[0]))map.set(cols[0],[]);
    cols[1].split(/[、，,;\s；/]+/).filter(Boolean).forEach(t=>map.get(cols[0]).push(t))
   }
   for(const [id,items] of map.entries())rawRx.push({id,items})
  }else{
   lines.forEach((line,i)=>{
    let content=line;
    if(/^[^\s,，、；;:：]{1,12}[:：]\s*/.test(content))content=content.replace(/^[^\s,，、；;:：]{1,12}[:：]\s*/,'');
    const items=content.split(/[、，,;\t；/\s]+/).filter(Boolean);
    if(items.length)rawRx.push({id:'RX'+String(i+1).padStart(3,'0'),items})
   })
  }
  if(rawRx.length<2)throw Error('至少需要 2 首有效处方才能进行统计与配伍分析');
  if(rawRx.length>5000)throw Error('单次前端预检上限为 5000 首处方');

  const changeLog=new Map();
  let dupRemoved=0,totalTokens=0;
  const rxList=[];
  for(const rx of rawRx){
   const seen=new Set(),herbs=[];
   for(const token of rx.items){
    const c=cleanToken(token,opts);
    if(!c)continue;
    if(c.changed){
     const key=c.raw+'→'+c.norm;
     const cur=changeLog.get(key)||{raw:c.raw,norm:c.norm,reason:c.reason||'格式整理',count:0};
     cur.count++;changeLog.set(key,cur)
    }
    if(opts.dedupe&&seen.has(c.norm)){dupRemoved++;continue}
    seen.add(c.norm);herbs.push(c.norm);totalTokens++
   }
   if(herbs.length)rxList.push({id:rx.id,herbs})
  }
  if(rxList.length<2)throw Error('清洗后有效处方不足 2 首，请检查输入格式');

  const freq=new Map(),unknown=new Map();
  const qi=new Map(),wei=new Map(),jing=new Map();
  let matchedOcc=0;
  for(const rx of rxList){
   for(const h of rx.herbs){
    freq.set(h,(freq.get(h)||0)+1);
    const info=DICT[h];
    if(info){
     matchedOcc++;
     const q=info[0].replace(/^微|^大/,'');
     qi.set(q,(qi.get(q)||0)+1);
     info[1].split(',').forEach(w=>{const k=w.replace(/^微/,'');wei.set(k,(wei.get(k)||0)+1)});
     info[2].split(',').forEach(j=>jing.set(j,(jing.get(j)||0)+1))
    }else unknown.set(h,(unknown.get(h)||0)+1)
   }
  }
  const sortedFreq=[...freq.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'zh'));
  // Pairwise co-occurrence among Top 40 herbs for fast responsive Apriori rules
  const topHerbs=sortedFreq.slice(0,40).map(x=>x[0]);
  const idxMap=new Map(topHerbs.map((h,i)=>[h,i]));
  const m=topHerbs.length,counts=topHerbs.map(h=>freq.get(h));
  const co=Array.from({length:m},()=>new Int32Array(m));
  for(const rx of rxList){
   const ids=[...new Set(rx.herbs.map(h=>idxMap.get(h)).filter(v=>v!==undefined))];
   for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){co[ids[i]][ids[j]]++;co[ids[j]][ids[i]]++}
  }
  const N=rxList.length,rules=[];
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){
   if(i===j||co[i][j]<2)continue;
   const both=co[i][j],sup=both/N,conf=both/counts[i],lift=conf/(counts[j]/N);
   rules.push({a:topHerbs[i],b:topHerbs[j],both,sup,conf,lift})
  }
  const mapList=[...changeLog.values()].sort((a,b)=>b.count-a.count);
  return {
   rxList,N,totalTokens,uniqueCount:sortedFreq.length,dupRemoved,
   sortedFreq,mapList,unknown:[...unknown.entries()].sort((a,b)=>b[1]-a[1]),
   matchRate:totalTokens?matchedOcc/totalTokens:0,
   qi:[...qi.entries()].sort((a,b)=>b[1]-a[1]),
   wei:[...wei.entries()].sort((a,b)=>b[1]-a[1]),
   jing:[...jing.entries()].sort((a,b)=>b[1]-a[1]),
   rules
  }
 }

 function drawFreqSvg(st,topN,pal){
  const list=st.sortedFreq.slice(0,topN);
  const W=760,rowH=26,top=48,bottom=42,H=Math.max(260,top+list.length*rowH+bottom);
  const L=112,R=W-92,max=list[0]?.[1]||1;
  let s='<rect width="100%" height="100%" fill="white"/>';
  s+='<text x="'+(W/2)+'" y="26" text-anchor="middle" font-size="15" font-weight="bold" fill="#18273c">高频中药使用频次 Top '+list.length+'（共 '+st.N+' 首处方）</text>';
  for(let i=0;i<=4;i++){
   const v=Math.round(max*i/4),x=L+(R-L)*v/max;
   s+='<line x1="'+x+'" y1="'+top+'" x2="'+x+'" y2="'+(H-bottom)+'" stroke="#e5ebf3" stroke-width=".7"/>';
   s+='<text x="'+x+'" y="'+(H-bottom+16)+'" text-anchor="middle" font-size="11" fill="#52647c">'+v+'</text>'
  }
  s+='<line x1="'+L+'" y1="'+top+'" x2="'+L+'" y2="'+(H-bottom)+'" stroke="#3a4659" stroke-width="1"/>';
  s+='<line x1="'+L+'" y1="'+(H-bottom)+'" x2="'+R+'" y2="'+(H-bottom)+'" stroke="#3a4659" stroke-width="1"/>';
  list.forEach(([herb,cnt],i)=>{
   const y=top+i*rowH,bw=(R-L)*cnt/max,bh=rowH*0.66,pct=(cnt/st.N*100).toFixed(1)+'%';
   const fill=i<3?pal[0]:i<8?pal[1]:pal[2];
   s+='<text x="'+(L-8)+'" y="'+(y+rowH/2+4)+'" text-anchor="end" font-size="12" fill="#1d2b40">'+esc(herb)+'</text>';
   s+='<rect x="'+L+'" y="'+(y+(rowH-bh)/2)+'" width="'+Math.max(2,bw)+'" height="'+bh+'" rx="3" fill="'+fill+'"><title>'+esc(herb+': '+cnt+' 次 ('+pct+')')+'</title></rect>';
   s+='<text x="'+(L+bw+6)+'" y="'+(y+rowH/2+4)+'" text-anchor="start" font-size="11" fill="#32445e">'+cnt+' ('+pct+')</text>'
  });
  s+='<text x="'+((L+R)/2)+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" font-weight="bold" fill="#18273c">出现方次（次）</text>';
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="8.5in" height="'+(H/90).toFixed(2)+'in" viewBox="0 0 '+W+' '+H+'" font-family="Arial, Microsoft YaHei, sans-serif">'+s+'</svg>',note:'统计口径：按清洗后的规范药名计数，括号内为含该药处方占总处方数（'+st.N+' 首）的比例。'}
 }

 function drawPropSvg(st,pal){
  const panels=[
   {title:'四气分布',data:st.qi,color:pal[0]},
   {title:'五味分布',data:st.wei,color:pal[4]||pal[1]},
   {title:'归经分布（前 10）',data:st.jing.slice(0,10),color:pal[5]||pal[2]}
  ];
  const W=880,H=390,top=52,bottom=32,colW=(W-48)/3;
  let s='<rect width="100%" height="100%" fill="white"/>';
  s+='<text x="'+(W/2)+'" y="26" text-anchor="middle" font-size="15" font-weight="bold" fill="#18273c">中药四气、五味与归经分布（属性匹配率 '+(st.matchRate*100).toFixed(1)+'%）</text>';
  panels.forEach((p,pi)=>{
   const x0=16+pi*(colW+8),innerL=x0+56,innerR=x0+colW-42;
   s+='<rect x="'+x0+'" y="'+top+'" width="'+colW+'" height="'+(H-top-bottom)+'" rx="8" fill="#fbfcfe" stroke="#e2e8f2"/>';
   s+='<text x="'+(x0+colW/2)+'" y="'+(top+22)+'" text-anchor="middle" font-size="13" font-weight="bold" fill="#1b304f">'+p.title+'</text>';
   const items=p.data,max=items[0]?.[1]||1;
   if(!items.length){s+='<text x="'+(x0+colW/2)+'" y="'+(H/2)+'" text-anchor="middle" font-size="12" fill="#8191a6">暂无匹配属性</text>';return}
   const avail=H-top-bottom-44,step=Math.min(26,avail/items.length),bh=step*0.6;
   items.forEach(([name,cnt],i)=>{
    const y=top+36+i*step,bw=(innerR-innerL)*cnt/max;
    s+='<text x="'+(innerL-6)+'" y="'+(y+step/2+4)+'" text-anchor="end" font-size="11.5" fill="#23344d">'+esc(name)+'</text>';
    s+='<rect x="'+innerL+'" y="'+(y+(step-bh)/2)+'" width="'+Math.max(2,bw)+'" height="'+bh+'" rx="2.5" fill="'+p.color+'"/>';
    s+='<text x="'+(innerL+bw+5)+'" y="'+(y+step/2+4)+'" text-anchor="start" font-size="10.5" fill="#475b75">'+cnt+'</text>'
   })
  });
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="9.5in" height="4.2in" viewBox="0 0 '+W+' '+H+'" font-family="Arial, Microsoft YaHei, sans-serif">'+s+'</svg>',note:'统计口径：按内置 165 味常见药典属性累计频次，一味药兼有多味或多归经时分别计次。未匹配药材见上方明细。'}
 }

 function drawRulesSvg(st,pal){
  const minSup=+$('htSup').value/100,minConf=+$('htConf').value/100,minLift=+$('htLift').value;
  const hit=st.rules.filter(r=>r.sup>=minSup&&r.conf>=minConf&&r.lift>minLift).sort((a,b)=>b.lift-a.lift||b.conf-a.conf);
  $('htRulesHeading').textContent='筛选命中关联规则：'+hit.length+' 条（展示前 40 条）';
  $('htRuleRows').innerHTML=hit.slice(0,40).map(r=>'<tr><td><b>'+esc(r.a)+'</b> → <b>'+esc(r.b)+'</b></td><td>'+r.both+'</td><td>'+(r.sup*100).toFixed(1)+'%</td><td>'+(r.conf*100).toFixed(1)+'%</td><td>'+r.lift.toFixed(2)+'</td></tr>').join('')||'<tr><td colspan="5">当前阈值下暂无命中规则，请适当调低支持度或置信度。</td></tr>';
  const show=hit.slice(0,30);
  const W=780,H=440,L=64,R=W-100,T=56,B=H-50;
  let s='<rect width="100%" height="100%" fill="white"/>';
  s+='<text x="'+(W/2)+'" y="28" text-anchor="middle" font-size="15" font-weight="bold" fill="#18273c">药对关联规则气泡图（命中 '+hit.length+' 条）</text>';
  if(!show.length){
   s+='<text x="'+(W/2)+'" y="'+(H/2)+'" text-anchor="middle" font-size="13" fill="#6d7e95">当前筛选条件下无匹配规则，请向左拖动上方阈值滑块</text>';
   return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="8.5in" height="4.8in" viewBox="0 0 '+W+' '+H+'" font-family="Arial, Microsoft YaHei, sans-serif">'+s+'</svg>',note:'支持度 = 同时含 A、B 的处方占比；置信度 = 含 A 的处方中也含 B 的比例；提升度 > 1 表示正向共现关联。',hit}
  }
  const sLo=Math.min(...show.map(r=>r.sup)),sHi=Math.max(...show.map(r=>r.sup));
  const cLo=Math.min(...show.map(r=>r.conf)),cHi=Math.max(...show.map(r=>r.conf));
  const sPad=Math.max(0.02,(sHi-sLo)*0.16),cPad=Math.max(0.03,(cHi-cLo)*0.18);
  const sMin=Math.max(0,sLo-sPad),sMax=Math.min(1,sHi+sPad);
  const cMin=Math.max(0,cLo-cPad),cMax=Math.min(1.04,cHi+cPad);
  const lMin=Math.min(...show.map(r=>r.lift)),lMax=Math.max(...show.map(r=>r.lift));
  const maxBoth=Math.max(...show.map(r=>r.both))||1;
  const px=v=>L+(v-sMin)/(sMax-sMin||.1)*(R-L),py=v=>B-(v-cMin)/(cMax-cMin||.1)*(B-T);
  const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  for(let i=0;i<=4;i++){
   const xv=sMin+(sMax-sMin)*i/4,yv=cMin+(cMax-cMin)*i/4;
   s+='<line x1="'+px(xv)+'" y1="'+T+'" x2="'+px(xv)+'" y2="'+B+'" stroke="#e6ebf3" stroke-width=".7"/>';
   s+='<line x1="'+L+'" y1="'+py(yv)+'" x2="'+R+'" y2="'+py(yv)+'" stroke="#e6ebf3" stroke-width=".7"/>';
   s+='<text x="'+px(xv)+'" y="'+(B+17)+'" text-anchor="middle" font-size="11" fill="#52647c">'+(xv*100).toFixed(1)+'%</text>';
   s+='<text x="'+(L-8)+'" y="'+(py(yv)+4)+'" text-anchor="end" font-size="11" fill="#52647c">'+Math.min(100,yv*100).toFixed(0)+'%</text>'
  }
  s+='<rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(B-T)+'" fill="none" stroke="#39465a" stroke-width="1"/>';
  s+='<text x="'+((L+R)/2)+'" y="'+(H-10)+'" text-anchor="middle" font-size="12" font-weight="bold" fill="#18273c">支持度 Support</text>';
  s+='<text x="16" y="'+((T+B)/2)+'" text-anchor="middle" font-size="12" font-weight="bold" fill="#18273c" transform="rotate(-90 16 '+((T+B)/2)+')">置信度 Confidence</text>';
  const loCol=pal[4]||'#4DBBD5',hiCol=pal[0]||'#E64B35';
  const placed=[];
  show.forEach((r,idx)=>{
   const x=px(r.sup),y=py(r.conf),rad=5+11*Math.sqrt(r.both/maxBoth);
   const col=mix(loCol,hiCol,lMax===lMin?0.5:(r.lift-lMin)/(lMax-lMin));
   s+='<circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+col+'" fill-opacity=".82" stroke="#ffffff" stroke-width="1"><title>'+esc(r.a+' → '+r.b+' | 支持度 '+(r.sup*100).toFixed(1)+'% | 置信度 '+(r.conf*100).toFixed(1)+'% | 提升度 '+r.lift.toFixed(2))+'</title></circle>';
   if(placed.length<8){
    const lx=Math.max(L+42,Math.min(R-42,x)),ly=Math.max(T+14,y-rad-4);
    if(placed.every(([px0,py0])=>Math.abs(px0-lx)>72||Math.abs(py0-ly)>15)){
     placed.push([lx,ly]);
     s+='<text x="'+lx+'" y="'+ly+'" text-anchor="middle" font-size="10" fill="#213148">'+esc(r.a+'→'+r.b)+'</text>'
    }
   }
  });
  // Lift colorbar
  s+='<defs><linearGradient id="htLiftScale" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="'+loCol+'"/><stop offset="1" stop-color="'+hiCol+'"/></linearGradient></defs>';
  s+='<text x="'+(R+14)+'" y="'+(T+12)+'" font-size="11" font-weight="bold" fill="#18273c">Lift</text>';
  s+='<rect x="'+(R+14)+'" y="'+(T+20)+'" width="12" height="110" fill="url(#htLiftScale)" stroke="#cbd5e1"/>';
  s+='<text x="'+(R+31)+'" y="'+(T+28)+'" font-size="10.5" fill="#475b75">'+lMax.toFixed(2)+'</text>';
  s+='<text x="'+(R+31)+'" y="'+(T+130)+'" font-size="10.5" fill="#475b75">'+lMin.toFixed(2)+'</text>';
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="8.5in" height="4.6in" viewBox="0 0 '+W+' '+H+'" font-family="Arial, Microsoft YaHei, sans-serif">'+s+'</svg>',note:'气泡大小映射共现方数，颜色映射提升度（Lift）；前 8 条高提升度规则已自动标注。',hit}
 }

 let lastHitRules=[];
 function renderChart(){
  if(!state)return;
  const pal=PALETTES[$('htPalette').value]||PALETTES.teal;
  $('tabFreqBar').hidden=activeTab!=='freq';
  $('tabRulesBar').hidden=activeTab!=='rules';
  $('htRulesWrap').hidden=activeTab!=='rules';
  let out;
  if(activeTab==='freq')out=drawFreqSvg(state,+$('htTopN').value,pal);
  else if(activeTab==='prop')out=drawPropSvg(state,pal);
  else{out=drawRulesSvg(state,pal);lastHitRules=out.hit||[]}
  $('htCanvas').innerHTML=out.svg;
  $('htChartNote').textContent=out.note
 }

 function run(){
  $('htError').textContent='';
  try{
   state=parsePrescriptions($('htInput').value,{alias:$('optAlias').checked,dedupe:$('optDedupe').checked,dose:$('optDose').checked});
  }catch(e){$('htError').textContent=e.message;return}
  $('htReport').hidden=false;
  $('htKpis').innerHTML=[
   ['有效处方数',state.N+' 首',''],
   ['规范药味数',state.uniqueCount+' 味',''],
   ['总用药频次',state.totalTokens+' 次',''],
   ['别名/炮制/清洗项',state.mapList.length+' 类',state.mapList.length?'warn':''],
   ['方内去重剔除',state.dupRemoved+' 次',''],
   ['属性速查覆盖率',(state.matchRate*100).toFixed(1)+'%','']
  ].map(([k,v,cls])=>'<div class="ht-kpi '+cls+'"><small>'+k+'</small><b>'+v+'</b></div>').join('');
  $('htAuditSummary').textContent=state.mapList.length?'自动检出 '+state.mapList.length+' 类疑似别名、炮制差异或剂量写法并完成归并，建议对照《中国药典》人工复核。':'当前处方药名书写较统一，未检出内置规则范围内的别名或炮制差异。';
  $('htMapRows').innerHTML=state.mapList.map(m=>'<tr><td>'+esc(m.raw)+'</td><td><b>'+esc(m.norm)+'</b></td><td>'+esc(m.reason)+'</td><td>'+m.count+'</td></tr>').join('')||'<tr><td colspan="4">暂无自动归并记录</td></tr>';
  $('htUnknownTitle').textContent='未命中内置速查表的药材（共 '+state.unknown.length+' 味，需人工核对性味归经）';
  $('htUnknownList').innerHTML=state.unknown.length?state.unknown.map(([h,n])=>'<span>'+esc(h)+' · '+n+'次</span>').join(''):'<span>全部药材均命中内置速查表</span>';
  renderChart()
 }

 function downloadBlob(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 function csvCell(v){const s=String(v);return /[,"\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}

 $('htSample').onclick=()=>{$('htInput').value=makeSample();run()};
 $('htClear').onclick=()=>{$('htInput').value='';$('htReport').hidden=true;$('htError').textContent='';state=null};
 $('htRun').onclick=run;
 $('htPalette').onchange=$('htTopN').onchange=renderChart;
 ['htSup','htConf','htLift'].forEach(id=>$(id).oninput=()=>{
  $('htSupV').textContent=$('htSup').value+'%';
  $('htConfV').textContent=$('htConf').value+'%';
  $('htLiftV').textContent=Number($('htLift').value).toFixed(1);
  renderChart()
 });
 document.querySelectorAll('.ht-tabs button').forEach(btn=>btn.onclick=()=>{
  activeTab=btn.dataset.tab;
  document.querySelectorAll('.ht-tabs button').forEach(b=>b.setAttribute('aria-selected',String(b===btn)));
  renderChart()
 });

 $('dlClean').onclick=()=>{
  if(!state)return;
  const rows=['处方编号,规范药名序列',...state.rxList.map(r=>[csvCell(r.id),csvCell(r.herbs.join(' '))].join(','))];
  downloadBlob(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv;charset=utf-8'}),'清洗后中药处方表.csv')
 };
 $('dlMap').onclick=()=>{
  if(!state)return;
  const rows=['原写法,预检归并名,处理类型,出现方次',...state.mapList.map(m=>[csvCell(m.raw),csvCell(m.norm),csvCell(m.reason),m.count].join(','))];
  downloadBlob(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv;charset=utf-8'}),'药名规范预检对照表.csv')
 };
 $('dlRules').onclick=()=>{
  const rows=['前项,后项,共现方数,支持度,置信度,提升度',...lastHitRules.map(r=>[csvCell(r.a),csvCell(r.b),r.both,r.sup.toFixed(4),r.conf.toFixed(4),r.lift.toFixed(4)].join(','))];
  downloadBlob(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv;charset=utf-8'}),'中药关联规则筛选结果.csv')
 };
 $('dlSvg').onclick=()=>{
  const svg=$('htCanvas').querySelector('svg');if(!svg)return;
  downloadBlob(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}),'中药挖掘-'+activeTab+'.svg')
 };
 $('dlPng').onclick=async()=>{
  const svg=$('htCanvas').querySelector('svg');if(!svg)return;
  const clone=svg.cloneNode(true),vb=clone.getAttribute('viewBox').split(/\s+/).map(Number);
  const w=Math.round(vb[2]*3),h=Math.round(vb[3]*3);
  clone.setAttribute('width',w);clone.setAttribute('height',h);
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}));
  try{
   const img=new Image();img.src=url;await img.decode();
   const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0);
   const blob=await new Promise(res=>c.toBlob(res,'image/png'));
   if(blob)downloadBlob(blob,'中药挖掘-'+activeTab+'-300dpi.png')
  }finally{URL.revokeObjectURL(url)}
 };

 $('htToConsult').onclick=()=>{
  if(state){
   const top5=state.sortedFreq.slice(0,5).map(x=>x[0]).join('、');
   const brief='【中药处方预检概况】已整理约 '+state.N+' 首处方、'+state.uniqueCount+' 味药（前五高频药示例：'+top5+'），预检发现 '+state.mapList.length+' 类疑似别名/炮制项、'+state.unknown.length+' 味待人工补录属性。希望咨询药典级人工规范、性味归经、关联规则/聚类与完整整理报告方案。';
   try{sessionStorage.setItem('shengxin-inquiry-draft',JSON.stringify({service:'中药数据挖掘',text:brief}))}catch{}
  }
  location.href='index.html?service=herbs#inquiry'
 };

 async function loadFile(f){
  if(!f)return;
  $('htSheetRow').hidden=true;$('htSheet').onchange=null;$('htError').textContent='';
  if(f.size>2097152||!/\.(xlsx|csv|tsv|txt)$/i.test(f.name)){$('htError').textContent='请使用 2 MB 内的 XLSX、CSV、TSV 或 TXT 文件';return}
  try{
   if(/\.xlsx$/i.test(f.name)){
    const book=workbook(await f.arrayBuffer()),sel=$('htSheet');
    sel.replaceChildren(...book.names.map((n,i)=>new Option(n,i)));
    $('htSheetRow').hidden=false;
    sel.onchange=()=>{$('htInput').value=book.read(sel.selectedIndex);run()};
    sel.onchange()
   }else{$('htInput').value=await f.text();run()}
  }catch(e){$('htError').textContent='文件读取失败：'+e.message}
 }
 $('htFile').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
 $('htDrop').ondragover=e=>e.preventDefault();
 $('htDrop').ondrop=e=>{e.preventDefault();loadFile(e.dataTransfer.files[0])};

 // Auto-load sample on first visit so visitors immediately see rich output
 $('htInput').value=makeSample();
 run();
})();
