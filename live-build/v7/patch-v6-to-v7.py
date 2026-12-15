import sys
s=open(sys.argv[1]).read()
def rep(old,new,n=1):
    global s
    c=s.count(old); assert c==n,(c,old[:80]); s=s.replace(old,new)
# 1. OpenBtn: optional onPress (in-app), fill (equal-width row), no arrow for in-app buttons
rep("""function A({page:e,label:n,primary:o,wide:l}){const s=y.PAGES[e];return(0,j.jsx)(d.default,{onPress:()=>(0,t.openExternal)(s.url),accessibilityRole:"link",style:{backgroundColor:o?h.C.bean:h.C.surface,borderColor:h.C.bean,borderWidth:2,borderRadius:14,paddingVertical:l?14:10,paddingHorizontal:14,minHeight:l?48:40,justifyContent:'center',alignItems:'center',marginTop:8,marginRight:l?0:6,alignSelf:l?'stretch':'flex-start'},children:(0,j.jsxs)(u.default,{style:{color:o?'#fff':h.C.bean,fontWeight:'800',fontSize:S(l?16:14),textAlign:'center'},children:[n||(0,C.t)('openIn',{page:I(e)})," \\u2197"]})})}""",
"""function A({page:e,label:n,primary:o,wide:l,onPress:xp,fill:xf}){const s=e?y.PAGES[e]:null,xb=l||xf;return(0,j.jsx)(d.default,{onPress:xp||(()=>(0,t.openExternal)(s.url)),accessibilityRole:xp?"button":"link",style:{backgroundColor:o?h.C.bean:h.C.surface,borderColor:h.C.bean,borderWidth:2,borderRadius:14,paddingVertical:xb?12:10,paddingHorizontal:12,minHeight:xb?48:40,justifyContent:'center',alignItems:'center',marginTop:xf?0:8,marginRight:xb?0:6,alignSelf:l?'stretch':xf?'auto':'flex-start',flex:xf?1:void 0,flexBasis:xf?0:void 0},children:(0,j.jsxs)(u.default,{style:{color:o?'#fff':h.C.bean,fontWeight:'800',fontSize:S(xb?16:14),textAlign:'center'},children:[n||(0,C.t)('openIn',{page:I(e)}),xp?"":" \\u2197"]})})}""")
# 2. Today card + Parade card: two equal buttons side by side
row="(0,b.jsxs)(d.default,{style:{flexDirection:'row',alignItems:'stretch',gap:10,marginTop:12},children:["
rep("""(0,b.jsxs)(d.default,{style:{flexDirection:'row',flexWrap:'wrap',marginTop:4},children:[(0,b.jsx)(u.Chip,{label:(0,y.t)('today.allGames'),onPress:()=>e('play')}),(0,b.jsx)(u.OpenBtn,{page:"play",primary:!0})]})""",
row+"""(0,b.jsx)(u.OpenBtn,{label:(0,y.t)('today.allGames'),onPress:()=>e('play'),fill:!0}),(0,b.jsx)(u.OpenBtn,{page:"play",primary:!0,fill:!0})]})""")
rep("""(0,b.jsxs)(d.default,{style:{flexDirection:'row',flexWrap:'wrap',marginTop:4},children:[(0,b.jsx)(u.Chip,{label:(0,y.t)('week.seeEntries'),onPress:()=>e('play:parade')}),(0,b.jsx)(u.OpenBtn,{page:"vote",label:(0,y.t)('vote.btn'),primary:!0})]})""",
row+"""(0,b.jsx)(u.OpenBtn,{label:(0,y.t)('week.seeEntries'),onPress:()=>e('play:parade'),fill:!0}),(0,b.jsx)(u.OpenBtn,{page:"vote",label:(0,y.t)('vote.btn'),primary:!0,fill:!0})]})""")
# 3. Bean card: both buttons full width, same style, stacked
rep("""(0,j.jsx)(f.default,{style:{flexDirection:'row',flexWrap:'wrap'},children:(0,j.jsx)(A,{page:"closet",label:(0,C.t)('bean.workbench')})}),(0,j.jsx)(T,{label:(0,C.t)('bean.explorer'),onPress:()=>(0,t.openExternal)((0,y.nftLink)(d.nftokenId))}),""",
"""(0,j.jsxs)(f.default,{style:{marginTop:8},children:[(0,j.jsx)(A,{page:"closet",label:(0,C.t)('bean.workbench'),wide:!0}),(0,j.jsx)(A,{label:(0,C.t)('bean.explorer'),onPress:()=>(0,t.openExternal)((0,y.nftLink)(d.nftokenId)),wide:!0})]}),""")
open(sys.argv[2],'w').write(s)
print("ok")
