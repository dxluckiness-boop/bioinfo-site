// One entry per style. No data, titles or account settings.
const figureStyles=[
 {name:'简洁双栏',tool:'*',settings:{w:7.2,h:5.4,font:'Arial',legend:9,term:8,titleSize:12,grid:false}},
 {name:'衬线宽幅',tool:'*',settings:{w:9,h:6,font:'Times New Roman',legend:11,term:10,titleSize:15,grid:true}},
 {name:'蓝橙 · 顶部标签',tool:'venn',settings:{vennPosition:'正上方',letters:false,totals:true,opacity:0.4,edge:1,colors:['#3179B1','#E58040','#2D9980','#9371BD','#DBB247','#CC5C82']}},
 {name:'低饱和 · 无描边',tool:'venn',settings:{vennPosition:'正下方',frame:false,letters:false,opacity:0.44,colors:['#5397BC','#D88494','#71ACA2','#CBA457','#9187BA','#86A55B']}},
 {name:'富集 · 蓝红渐变',tool:['go','kegg','bar','stick','gobar'],settings:{low:'#B62947',high:'#305E9C',paint:'显著性',grid:true,frame:false,radius:6,bar:0.64}},
 {name:'分组 · 青橙紫',tool:['go','combo','gobar'],settings:{colors:['#238B78','#DE752C','#7466A8'],paint:'分类配色',bar:0.72,frame:true}}
];
