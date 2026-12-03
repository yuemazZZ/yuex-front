import { Ref } from 'vue';

interface Options {
  title?: string;
}
interface Return {
  title: Ref<string>;
  visible: Ref<boolean>;
  openDialog: () => void;
  closeDialog: () => void;
}
export default (ops?: Options): Return => {
  const visible = ref(false);
  // ops 是可选参数，必须用可选链：无参调用 useDialog() 时 ops 为 undefined，
  // 直接取 ops.title 会在组件 setup 阶段抛 TypeError，导致该组件挂载失败、所在页面整页空白
  const title = ref(ops?.title || '');

  const openDialog = () => {
    visible.value = true;
  };

  const closeDialog = () => {
    visible.value = false;
  };

  return {
    title,
    visible,

    openDialog,
    closeDialog
  };
};
