package com.cinemateca.repertorio.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverter
import androidx.room.TypeConverters
import com.cinemateca.repertorio.domain.Mode

class ModeConverter {
    @TypeConverter
    fun fromMode(mode: Mode): String = mode.name

    @TypeConverter
    fun toMode(value: String): Mode = Mode.valueOf(value)
}

@Database(
    entities = [
        DiaryEntryEntity::class,
        ProgressEntity::class,
        FavoriteEntity::class,
        ShelfEntity::class,
        ShelfItemEntity::class,
        GoalEntity::class,
    ],
    version = 1,
    exportSchema = false,
)
@TypeConverters(ModeConverter::class)
abstract class RepertorioDatabase : RoomDatabase() {

    abstract fun dao(): RepertorioDao

    companion object {
        fun build(context: Context): RepertorioDatabase =
            Room.databaseBuilder(
                context.applicationContext,
                RepertorioDatabase::class.java,
                "repertorio.db",
            ).build()
    }
}
