package com.sellerapp;

import com.facebook.react.ReactPackage;
import com.facebook.react.shell.MainReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

// Additional packages
import com.reactnativecommunity.asyncstorage.AsyncStoragePackage;
import com.reactnativecommunity.geolocation.GeolocationPackage;
import com.reactnativecommunity.netinfo.NetInfoPackage;
import com.airbnb.android.react.lottie.LottiePackage;
import com.swmansion.gesturehandler.RNGestureHandlerPackage;
import com.imagepicker.ImagePickerPackage;
import com.rnmaps.maps.MapsPackage;
import com.mrousavy.mmkv.MmkvPackage;
import com.zoontek.rnpermissions.RNPermissionsPackage;
import com.swmansion.reanimated.ReanimatedPackage;
import com.th3rdwave.safeareacontext.SafeAreaContextPackage;
import com.swmansion.rnscreens.RNScreensPackage;
import com.horcrux.svg.SvgPackage;
import com.oblador.vectoricons.VectorIconsPackage;

public class PackageList {
    private final ReactApplicationContext reactContext;
    private final MainReactPackage mainReactPackage;

    public PackageList(ReactApplicationContext reactContext) {
        this.reactContext = reactContext;
        this.mainReactPackage = new MainReactPackage();
    }

    public List<ReactPackage> getPackages() {
        List<ReactPackage> packages = new ArrayList<>();
        packages.add(mainReactPackage);
        packages.add(new AsyncStoragePackage());
        packages.add(new GeolocationPackage());
        packages.add(new NetInfoPackage());
        packages.add(new LottiePackage());
        packages.add(new RNGestureHandlerPackage());
        packages.add(new ImagePickerPackage());
        packages.add(new MapsPackage());
        packages.add(new MmkvPackage());
        packages.add(new RNPermissionsPackage());
        packages.add(new ReanimatedPackage());
        packages.add(new SafeAreaContextPackage());
        packages.add(new RNScreensPackage());
        packages.add(new SvgPackage());
        packages.add(new VectorIconsPackage());
        return packages;
    }
}